import { useMemo, useCallback } from "react";
import { useChatRuntime } from "@assistant-ui/react-ai-sdk";
import { AuiConfig, Tools } from "@assistant-ui/react";
import type { ZodType } from "zod";
import { toolkit } from "@/features/action-executor/toolkit";
import { TOOL_DEFINITIONS_JSON } from "@/features/action-executor/action-tools";
import { buildContextInputs } from "@/features/page-context/context-builder";
import { DifyChatTransport, type DifyChatTransportDeps } from "@/services/dify/dify-chat-transport";
import { clearCurrentSession } from "@/services/dify/dify-conversation";
import { suggestionAdapter } from "@/services/suggestion/suggestion-adapter";
import { APP_ENV } from "@/constants/api";
import type { UIMessage } from "ai";

// Dify AI SDK 助手 Hook（应用装配层）
// 使用 @assistant-ui/react-ai-sdk 的 useChatRuntime
// 传输层只依赖注入的 toolSchemas / buildInputs，不 import 业务层

type ToolSchemas = Record<string, { description: string; inputSchema: ZodType }>;

// AI SDK 工具注册：从 action-executor toolkit 提取 description + zod 参数 schema
const buildToolSchemas = (): ToolSchemas => ({
  click_element: { description: toolkit.click_element.description, inputSchema: toolkit.click_element.parameters as ZodType },
  navigate_to: { description: toolkit.navigate_to.description, inputSchema: toolkit.navigate_to.parameters as ZodType },
  fill_input: { description: toolkit.fill_input.description, inputSchema: toolkit.fill_input.parameters as ZodType },
  scroll_to: { description: toolkit.scroll_to.description, inputSchema: toolkit.scroll_to.parameters as ZodType },
  highlight_element: { description: toolkit.highlight_element.description, inputSchema: toolkit.highlight_element.parameters as ZodType },
  batch_fill: { description: toolkit.batch_fill.description, inputSchema: toolkit.batch_fill.parameters as ZodType }
});

// Dify inputs：页面上下文 + 工具定义 JSON + 宿主环境标识（原 buildDifyInputs 逻辑，随归属上移至此）
const buildInputs = (): Record<string, string> => {
  const config = (globalThis as unknown as Record<string, unknown>).__web_assistant_config__ as Record<string, unknown> | undefined;
  const dev = config?.dev as string | undefined;
  return {
    ...buildContextInputs(),
    tools: TOOL_DEFINITIONS_JSON,
    dev: dev ?? APP_ENV.DIFY_DEV
  };
};

// 传输层依赖装配（模块级常量，引用稳定）
const transportDeps: DifyChatTransportDeps = {
  toolSchemas: buildToolSchemas(),
  buildInputs
};

export const useDifySDKAssistant = (
  messageRepository?: {
    messages: Array<{ message: UIMessage; parentId: string | null }>;
    headId?: string;
  },
) => {
  const config = useMemo(() => AuiConfig({ tools: Tools({ toolkit }) }), []);
  const transport = useMemo(() => new DifyChatTransport(transportDeps), []);

  const runtime = useChatRuntime({
    transport,
    adapters: {
      suggestion: suggestionAdapter,
    },
    messageRepository,
  });

  const clearConversation = useCallback(() => {
    clearCurrentSession();
  }, []);

  return { runtime, config, clearConversation };
};