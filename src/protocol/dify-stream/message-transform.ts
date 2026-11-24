// 发送前消息变换（纯函数，仅类型依赖 AI SDK）
// 流水线：1) assistant 移除 tool-call 部分 → 2) 最后一条 assistant 的 tool-result 补成 tool 消息
// → 3) 移除所有 assistant 消息 → 4) 截断到最后一个 user 消息（从该轮开始发送）
// 供 DifyChatTransport.sendMessages 使用，逻辑可单测

import type { ModelMessage } from "ai";

const isPartType = (part: unknown, type: string): boolean =>
  typeof part === "object" && part !== null && "type" in part && (part as { type?: string }).type === type;

/** 移除 assistant 消息中的 tool-call 部分（保留 text / tool-result） */
export const stripToolCallsFromAssistant = (msg: ModelMessage): ModelMessage => {
  if (msg.role === "assistant" && Array.isArray(msg.content)) {
    return {
      ...msg,
      content: msg.content.filter((part) => !isPartType(part, "tool-call"))
    };
  }
  return msg;
};

/** 从最后一条 assistant 消息提取 tool-result，补成 tool 角色消息（无结果则空数组） */
export const extractToolResultMessages = (messages: readonly ModelMessage[]): readonly ModelMessage[] => {
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  if (!lastAssistant || !Array.isArray(lastAssistant.content)) return [];
  const toolResults = lastAssistant.content.filter((part) => isPartType(part, "tool-result"));
  if (toolResults.length === 0) return [];

  return [
    {
      role: "tool",
      content: toolResults.map((part) => {
        const partUnk = part as unknown as Record<string, unknown>;
        const rawOutput = partUnk.output ?? partUnk.result;
        return {
          type: "tool-result" as const,
          toolCallId: partUnk.toolCallId as string,
          toolName: partUnk.toolName as string,
          output:
            typeof rawOutput === "string"
              ? { type: "text" as const, value: rawOutput }
              : { type: "text" as const, value: JSON.stringify(rawOutput ?? "") }
        };
      })
    } as unknown as ModelMessage
  ];
};

/** 移除所有 assistant 消息 */
const removeAssistantMessages = (messages: readonly ModelMessage[]): ModelMessage[] =>
  messages.filter((msg) => msg.role !== "assistant");

/** 从最后一个 user 消息开始保留（截断此前内容） */
export const truncateFromLastUser = (messages: readonly ModelMessage[]): ModelMessage[] => {
  let startIndex = 0;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") {
      startIndex = i;
      break;
    }
  }
  return messages.slice(startIndex);
};

/** 发送前完整变换流水线 */
export const prepareModelMessages = (messages: readonly ModelMessage[]): ModelMessage[] => {
  const stripped = messages.map(stripToolCallsFromAssistant);
  const withToolResults = [...stripped, ...extractToolResultMessages(stripped)];
  const withoutAssistant = removeAssistantMessages(withToolResults);
  return truncateFromLastUser(withoutAssistant);
};