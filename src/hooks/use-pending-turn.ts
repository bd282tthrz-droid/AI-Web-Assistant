// 断点续传 hooks（状态与编排分离）
// usePendingTurnState   — 纯状态：装配 store（读 pending）+ ResumeState，无副作用
// useResumePendingTurn  — 用例编排：调用 Dify 工作流事件续传，驱动 state 更新 + 竞态防护
//   拆分依据：AI-Agent 编码规范「use<X>Form.ts 装配 store / use<X>Submit.ts 用例编排」

import { useCallback, useEffect, useRef, useState } from "react";
import { usePendingTurnStore } from "@/services/dify/pending-turn-store";
import { resumeWorkflowEvents } from "@/protocol/dify-stream/workflow-resume";
import { DIFY_CONFIG } from "@/constants/api";
import { getVisitorId } from "@/services/dify/dify-conversation";

export interface ResumeState {
  readonly status: "idle" | "resuming" | "done" | "failed";
  readonly text: string;
  readonly error?: string;
}

/** 纯状态 hook：装配 pending store + ResumeState。零请求/副作用 */
export const usePendingTurnState = () => {
  const pending = usePendingTurnStore((s) => s.pending);
  const [state, setState] = useState<ResumeState>({ status: "idle", text: "" });
  return { pending, state, setState };
};

/** 伪流式 reveal：每帧推进的字符数 */
const REVEAL_PER_FRAME = 8;

/** 用例编排 hook：发起续传请求（副作用仅于此），更新 ResumeState */
export const useResumePendingTurn = () => {
  const { pending, state, setState } = usePendingTurnState();
  const abortRef = useRef<AbortController | null>(null);
  // 伪流式 reveal：Dify 回放中断 run 时以 message_replace 一次性给整段全文，
  // 这里把 target 拆成逐帧推进，视觉上与正常回复的流式效果一致
  const targetRef = useRef("");
  const shownRef = useRef("");
  const rafRef = useRef<number | null>(null);

  const scheduleReveal = useCallback(() => {
    if (rafRef.current != null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const target = targetRef.current;
      const next = target.slice(0, shownRef.current.length + REVEAL_PER_FRAME);
      shownRef.current = next;
      setState({ status: "resuming", text: next });
      if (next.length < target.length) scheduleReveal();
    });
  }, [setState]);

  // 卸载时中止续传请求 + 取消 reveal 帧
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startResume = useCallback(async () => {
    if (!pending?.workflowRunId) {
      console.info("[pending-turn] startResume skipped, no workflowRunId", pending);
      return;
    }
    // 标记已主动发起续传：此后落库检测命中时才会 bumpRestart 重建；
    // 未点过（resumed 缺省）的中断回合靠"历史落库即展示"收敛，不做自动重建。
    usePendingTurnStore.getState().setPending({ resumed: true });
    console.info("[pending-turn] startResume", {
      pending,
      url: `${DIFY_CONFIG.BASE_URL}/workflow/${pending.workflowRunId}/events?user=${getVisitorId()}&include_state_snapshot=true`
    });
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    targetRef.current = "";
    shownRef.current = "";
    setState({ status: "resuming", text: "" });

    const result = await resumeWorkflowEvents(
      DIFY_CONFIG.BASE_URL,
      DIFY_CONFIG.API_KEY,
      pending.workflowRunId,
      getVisitorId(),
      {
        onReset: (text) => {
          targetRef.current = text;
          shownRef.current = "";
          scheduleReveal();
        },
        onDelta: (delta) => {
          targetRef.current += delta;
          scheduleReveal();
        }
      },
      controller.signal
    );

    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;

    if (result.ok && result.finished) {
      console.info("[pending-turn] resume finished", { textLen: targetRef.current.length });
      setState({ status: "done", text: targetRef.current });
      // 不立即清凭证/重建线程：等 Dify 历史落库（answer 非空）后由
      // useConversationHistory 检测到 completed 再 clearPending + bumpRestart，
      // 避免重建线程时历史里 answer 尚未写入导致助手内容被跳过。
    } else if (!result.ok && result.error && controller.signal.aborted) {
      // 用户中止，忽略
    } else {
      setState({
        status: "failed",
        text: targetRef.current,
        error: result.error ?? (result.status != null ? `HTTP ${result.status}` : "Resume failed")
      });
    }
  }, [pending?.workflowRunId, scheduleReveal]);

  return { pending, state, startResume };
};