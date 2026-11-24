// 会话历史领域（纯函数 + 类型，0 import）
// 从 localStorage raw 字符串解析为历史会话列表；非法输入归回空数组

export interface ConversationHistoryItem {
  readonly conversationId: string;
  readonly lastMessage: string;
  readonly timestamp: number;
}

/** 解析历史会话列表：空/非法 JSON/非数组 均返回空数组 */
export const parseConversationHistory = (raw: string | null): ConversationHistoryItem[] => {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ConversationHistoryItem[]) : [];
  } catch {
    return [];
  }
};