// Dify 会话管理
// 会话 ID / 访客标识 / 历史列表全部存 localStorage（按 origin 隔离，跨标签页/跨访问共享）
// 历史列表的解析/校验在 @/domain/conversation-history

import { parseConversationHistory, type ConversationHistoryItem } from "@/domain/conversation-history";

const VISITOR_ID_KEY = "ai-assist-visitor-id";
const CONVERSATION_ID_KEY = "ai-assist-conversation-id";
const HISTORY_KEY = "ai-assist-history";
const MAX_HISTORY = 50;

// ============ 访客标识（localStorage，跨会话持久） ============

// 获取或生成持久化访客 ID（跨标签页/跨访问不变）
export const getVisitorId = (): string => {
  try {
    const existing = localStorage.getItem(VISITOR_ID_KEY);
    if (existing) return existing;

    const id = `visitor_${crypto.randomUUID()}`;
    localStorage.setItem(VISITOR_ID_KEY, id);
    return id;
  } catch {
    return `visitor_${Date.now()}`;
  }
};

// ============ 当前会话管理（localStorage，跨标签页/跨访问持久） ============

// 获取当前会话 ID
export const getConversationId = (): string | null => {
  try {
    return localStorage.getItem(CONVERSATION_ID_KEY);
  } catch {
    // localStorage 不可用时降级返回 null
    return null;
  }
};

// 保存当前会话 ID（新标签/重新打开浏览器可继续同一会话）
export const setConversationId = (conversationId: string): void => {
  try {
    localStorage.setItem(CONVERSATION_ID_KEY, conversationId);
  } catch {
    // 隐私模式或存储已满，静默失败
  }
};

// 清空当前会话
export const clearCurrentSession = (): void => {
  try {
    localStorage.removeItem(CONVERSATION_ID_KEY);
  } catch {
    // 静默失败
  }
};

// ============ 历史会话管理（localStorage） ============

// 读取历史会话列表
const loadHistory = (): ConversationHistoryItem[] => {
  try {
    // IO 读取留在服务层；解析/校验在 domain
    return parseConversationHistory(localStorage.getItem(HISTORY_KEY));
  } catch {
    return [];
  }
};

// 保存到历史列表（最新在前，最多保留 MAX_HISTORY 条）
// 无条件写入，不要求用户提供 email（历史恢复不依赖邮箱）
export const saveToHistory = (conversationId: string, lastMessage: string): void => {
  try {
    const history = loadHistory();
    const newItem: ConversationHistoryItem = {
      conversationId,
      lastMessage,
      timestamp: Date.now()
    };
    // 去重：移除同 ID 旧记录
    const filtered = history.filter((item) => item.conversationId !== conversationId);
    filtered.unshift(newItem);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(filtered.slice(0, MAX_HISTORY)));
  } catch {
    // 存储已满或不可用，静默失败
  }
};

// 获取历史会话列表
export const getHistory = (): ConversationHistoryItem[] => {
  return loadHistory();
};

// 清空全部历史
export const clearHistory = (): void => {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // 静默失败
  }
};
