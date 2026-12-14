// 断点续传凭证领域（纯函数 + 类型，0 import）
// 从 localStorage raw 字符串解析为结构化凭证；结构非法返回 null
// 与运行时检查对齐：workflowRunId / conversationId 可选

export interface PendingTurn {
  readonly workflowRunId?: string;
  readonly conversationId?: string;
  readonly userText: string;
  readonly sentAt: number;
  /** 是否用户主动发起过续传（区分「中断未点」与「Resume 后等落库」） */
  readonly resumed?: boolean;
}

/** 解析续传凭证：空/非法 JSON/形状不符均返回 null */
export const parsePendingTurn = (raw: string | null): PendingTurn | null => {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !("userText" in parsed) || !("sentAt" in parsed)) {
      return null;
    }
    return parsed as PendingTurn;
  } catch {
    return null;
  }
};