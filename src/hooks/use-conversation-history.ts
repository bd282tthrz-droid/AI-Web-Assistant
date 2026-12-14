// 会话历史恢复 Hook
// 从 Dify API 获取历史消息，返回 messageRepository 供 useChatRuntime 消费

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { getConversationId } from "@/services/dify/dify-conversation";
import { getPendingTurnSync, usePendingTurnStore } from "@/services/dify/pending-turn-store";
import { fetchConversationMessages } from "@/services/dify/dify-api";
import { useDifyMessageStore } from "@/services/dify/dify-message-store";
import { createDebugLogger } from "@/utils/debug-log";

const debugLog = createDebugLogger("[conversation-history]");

interface MessageRepo {
  messages: Array<{ message: UIMessage; parentId: string | null }>;
  headId?: string;
}

export const useConversationHistory = (): {
  messageRepository: MessageRepo | undefined;
} => {
  const conversationId = getConversationId();
  // React 侧订阅 pending，清凭证（落库后）触发下方 useMemo 重算，按钮随之消失
  const pendingSnapshot = usePendingTurnStore((s) => s.pending);

  const { data } = useQuery({
    queryKey: ["conversation-history", conversationId],
    queryFn: () => fetchConversationMessages(conversationId!, 20),
    enabled: !!conversationId,
    // 组件卸载后重新挂载时始终重新请求，避免缓存旧 feedback 数据
    refetchOnMount: "always",
    // 断点续传进行/完成后：凭证仍在 → 轮询历史等待 answer 落库，落库后自动
    // 触发 clearPending + bumpRestart（在下方落库检测中），线程重建展示完整内容
    refetchInterval: () => (getPendingTurnSync() ? 3000 : false),
  });

  // 渲染阶段写入 store，AssistantMessage 挂载时通过订阅读到最新值
  if (conversationId && data?.data) {
    // 严格手动模式：只有用户主动续传过（resumed=true 且在等待落库）才清理凭证并重建；
    // 未点过续传的中断回合，无论历史是否落库都保留凭证 → Resume 按钮稳定显示，等待用户点击。
    const p = getPendingTurnSync();
    if (p?.resumed === true) {
      // 判据：该回合的 assistant 回复（answer）是否非空 = 是否真正完成
      // 注意：query 发出即入历史（answer 为空），不能用"历史里有没有"判断
      const row = data.data.find((r) => Math.abs((r.created_at ?? 0) - p.sentAt / 1000) < 60);
      const completed = !!row?.answer;
      debugLog.log("[pending-turn] resumed history check", { hasPending: true, completed, rows: data.data.length });
      if (completed) {
        // 续传完成且历史已落库 → 清凭证 + 触发线程重建，从完整历史展示该回合
        usePendingTurnStore.getState().clearPending();
        usePendingTurnStore.getState().bumpRestart();
      }
    }
    const store = useDifyMessageStore.getState();
    for (const row of data.data) {
      if (!row.id) continue;
      const uiId = `${conversationId}:${row.id}:assistant`;
      store.setDifyId(uiId, row.id);
      if (row.feedback?.rating) {
        debugLog.log("setReaction:", uiId, row.feedback.rating === "like" ? "up" : "down");
        store.setReaction(uiId, row.feedback.rating === "like" ? "up" : "down");
      }
    }
  }

  const messageRepository = useMemo<MessageRepo | undefined>(() => {
    if (!conversationId || !data?.data) return undefined;

    const messages: MessageRepo["messages"] = [];
    let parentId: string | null = null;

    // 断点续传凭证（构建时判断哪些行属于"未完成回合"）；pendingSnapshot 变化
    // （落库清凭证后）会触发重算 → isPending 幽灵消息/按钮随之移除
    const pending = pendingSnapshot ?? getPendingTurnSync();
    let pendingRowFound = false;

    for (const [index, row] of data.data.entries()) {
      const isPendingTurn = !!pending && Math.abs((row.created_at ?? 0) - pending.sentAt / 1000) < 60;
      if (isPendingTurn) pendingRowFound = true;
      for (const [role, text] of [
        ["user", row.query],
        ["assistant", row.answer]
      ] as const) {
        if (!text) continue;

        const id = `${conversationId}:${row.id ?? index}:${role}`;
        // 未完成回合：query 已入历史但 answer 为空 → user 消息标 isPending（下方显示 Resume）
        const isUnfinishedUser = role === "user" && isPendingTurn && !row.answer;
        messages.push({
          message: {
            id,
            role,
            parts: [{ type: "text", text }],
            metadata: { custom: { isHistory: true, ...(isUnfinishedUser && { isPending: true }) } }
          } as UIMessage,
          parentId
        });
        parentId = id;
      }
    }

    // 兜底：历史完全未含该回合 → 附加幽灵 user 消息（重开时手动 Resume）
    if (pending?.userText && !pendingRowFound) {
      debugLog.log("[pending-turn] repo build ghost", { sentAt: pending.sentAt, hasRunId: pending.workflowRunId != null });
      const ghostId = `pending-${pending.sentAt}`;
      messages.push({
        message: {
          id: ghostId,
          role: "user",
          parts: [{ type: "text", text: pending.userText }],
          metadata: { custom: { isHistory: true, isPending: true } }
        } as UIMessage,
        parentId
      });
      parentId = ghostId;
    }

    const repo = { messages, headId: parentId ?? undefined };
    debugLog.log("built messageRepository:", repo.messages.length, "headId:", repo.headId);
    return repo;
  }, [conversationId, data, pendingSnapshot]);

  return { messageRepository };
};
