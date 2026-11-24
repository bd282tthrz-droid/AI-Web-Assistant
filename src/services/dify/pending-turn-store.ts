// 未完成回合记录（断点续传凭证）
// 发送消息时写入：userText + workflowRunId + conversationId
// 用途：SSR 切路由卸载助手（SSE 断开）后，重开时可手动发起 Dify 工作流事件续传
// 成功入库（历史可拉回）后清除

import { create } from "zustand";
import { parsePendingTurn, type PendingTurn } from "@/domain/resume-credential";

const STORAGE_KEY = "ai-assist-pending-turn";

export type { PendingTurn };

interface PendingTurnStore {
  readonly pending: PendingTurn | null;
  /** 合并更新（transport 先记 userText，流中补填 workflowRunId） */
  setPending: (partial: Partial<PendingTurn>) => void;
  clearPending: () => void;
  /** 续传完成后的重建信号（ChatDialog 以 key={restartEpoch} 重挂拉完整历史） */
  readonly restartEpoch: number;
  bumpRestart: () => void;
}

const loadPending = (): PendingTurn | null => {
  try {
    // IO 读取 + 日志留在 store；结构解析/校验在 domain
    const pending = parsePendingTurn(localStorage.getItem(STORAGE_KEY));
    console.info("[pending-turn] loadPending", pending);
    return pending;
  } catch {
    return null;
  }
};

const savePending = (pending: PendingTurn | null): void => {
  try {
    if (pending) localStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* silent */
  }
};

export const usePendingTurnStore = create<PendingTurnStore>((set) => ({
  pending: loadPending(),
  restartEpoch: 0,
  setPending: (partial) =>
    set((state) => {
      const next: PendingTurn = { ...(state.pending ?? { userText: "", sentAt: 0 }), ...partial };
      savePending(next);
      console.info("[pending-turn] setPending", next);
      return { pending: next };
    }),
  clearPending: () => {
    savePending(null);
    set({ pending: null });
    console.info("[pending-turn] clearPending");
  },
  bumpRestart: () => set((s) => ({ restartEpoch: s.restartEpoch + 1 }))
}));

/** 非 React 场景同步读取（transport / resume 服务） */
export const getPendingTurnSync = (): PendingTurn | null => loadPending();

export const clearPendingTurnSync = (): void => savePending(null);