// 断点续传 hook
// 未完成回合（pending 存在且未入库）时，暴露 Resume 状态与操作：
// 调用 Dify 工作流事件续传，实时累积 message 增量，完成后清 pending 并触发线程重建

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

export const usePendingTurnResume = () => {
  const pending = usePendingTurnStore((s) => s.pending);
  const [state, setState] = useState<ResumeState>({ status: "idle", text: "" });
  const abortRef = useRef<AbortController | null>(null);
  const textRef = useRef("");

  // 卸载时中止续传请求
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const startResume = useCallback(async () => {
    if (!pending?.workflowRunId) {
      console.info("[pending-turn] startResume skipped, no workflowRunId", pending);
      return;
    }
    console.info("[pending-turn] startResume", {
      pending,
      url: `${DIFY_CONFIG.BASE_URL}/workflow/${pending.workflowRunId}/events?user=${getVisitorId()}&include_state_snapshot=true`
    });
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    textRef.current = "";
    setState({ status: "resuming", text: "" });

    const result = await resumeWorkflowEvents(
      DIFY_CONFIG.BASE_URL,
      DIFY_CONFIG.API_KEY,
      pending.workflowRunId,
      getVisitorId(),
      {
        onReset: (text) => {
          textRef.current = text;
          setState({ status: "resuming", text });
        },
        onDelta: (delta) => {
          textRef.current += delta;
          setState({ status: "resuming", text: textRef.current });
        }
      },
      controller.signal
    );

    if (result.ok && result.finished) {
      console.info("[pending-turn] resume finished", { textLen: textRef.current.length });
      setState({ status: "done", text: textRef.current });
      // 已入库：清凭证 + 触发线程重建（拉完整历史展示）
      usePendingTurnStore.getState().clearPending();
      usePendingTurnStore.getState().bumpRestart();
    } else if (!result.ok && result.error && controller.signal.aborted) {
      // 用户中止，忽略
    } else {
      setState({
        status: "failed",
        text: textRef.current,
        error: result.error ?? (result.status != null ? `HTTP ${result.status}` : "Resume failed")
      });
    }
  }, [pending?.workflowRunId]);

  return { pending, state, startResume };
};
