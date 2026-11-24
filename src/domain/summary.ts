// 页面总结领域（纯数据 + 判定函数，无任何 import）
// 用户输入文本包含以下关键词时，视为页面总结意图（中英文）
export const PAGE_SUMMARY_KEYWORDS = [
  "summarize",
  "summarise",
  "summarize this page",
  "summary of this page",
  "总结",
  "摘要",
  "概括",
  "页面总结",
  "分析页面"
] as const;

// 发送给 Dify 的页面总结 prompt（页面上下文已通过 inputs 自动注入）
export const SUMMARY_PROMPT =
  "Please analyze and summarize the current page for me. Include what this page is about, its main purpose, key sections, and important details.";

// 消息类型标记：用户请求消息携带（metadata.custom.type）
export const MESSAGE_TYPE_PAGE_SUMMARY = "page-summary";
// 回复消息标记：transport 检测到总结请求后注入（metadata.custom.pageSummary）
export const METADATA_PAGE_SUMMARY = "pageSummary";

// 页面总结意图判定：消息带显式 marker，或输入文本包含总结关键词
export const isSummaryRequest = (userText: string, explicitType: string | undefined): boolean =>
  explicitType === MESSAGE_TYPE_PAGE_SUMMARY ||
  PAGE_SUMMARY_KEYWORDS.some((keyword) => userText.toLowerCase().includes(keyword));