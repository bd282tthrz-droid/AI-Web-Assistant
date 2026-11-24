import { streamText, toUIMessageStream, convertToModelMessages } from "ai";
import type { ChatTransport, ChatRequestOptions, UIMessage, UIMessageChunk, TextStreamPart } from "ai";
import { z } from "zod";
import { getConversationId, getVisitorId, setConversationId, saveToHistory } from "../dify-conversation";
import { DIFY_CONFIG } from "@/constants/api";
import { METADATA_PAGE_SUMMARY, isSummaryRequest } from "@/domain/summary";
import { createDebugLogger } from "@/utils/debug-log";
import { useNodeProgress } from "../node-progress-store";
import { useTurnStore } from "../turn-store";
import { usePendingTurnStore } from "../pending-turn-store";
import { useStoppedState } from "../stopped-state";
import { useDifyMessageStore } from "../dify-message-store";
import { useNewMessageStore } from "../new-message-store";
import { difyProvider, setStopSignal } from "./provider";
import { createErrorStream, createLogTransform, createDedupTransform } from "@/protocol/dify-stream/stream-utils";
import { prepareModelMessages } from "@/protocol/dify-stream/message-transform";

// Dify ChatTransport 实现
// 将 dify-ai-provider (LanguageModelV2) 桥接到 AI SDK 的 ChatTransport 接口
// 供 @assistant-ui/react-ai-sdk 的 useChatRuntime 使用
// 业务依赖（工具 schema / inputs 构建）通过构造器注入，本层不 import features/hooks

const debugLog = createDebugLogger("[dify-chat-transport]");

// 模块级停止控制器
let _stopController: AbortController | null = null;

export const cancelStream = () => {
  useStoppedState.getState().set(true);
  _stopController?.abort();
};

// 传输层依赖（由应用装配层注入，保持依赖方向单向：features → services）
export interface DifyChatTransportDeps {
  // AI SDK 工具注册（description + zod 参数 schema，来自 action-executor toolkit）
  readonly toolSchemas: Readonly<Record<string, { description: string; inputSchema: z.ZodType }>>;
  // Dify inputs 构建器（页面上下文 + 工具定义 JSON + 宿主环境标识）
  readonly buildInputs: () => Record<string, string>;
}

export class DifyChatTransport implements ChatTransport<UIMessage> {
  private readonly deps: DifyChatTransportDeps;

  constructor(deps: DifyChatTransportDeps) {
    this.deps = deps;
  }

  async sendMessages(
    options: {
      trigger: "submit-message" | "regenerate-message";
      chatId: string;
      messageId: string | undefined;
      messages: UIMessage[];
      abortSignal: AbortSignal | undefined;
    } & ChatRequestOptions
  ): Promise<ReadableStream<UIMessageChunk>> {
    const { messages, abortSignal, headers } = options;
    // 开启新一轮：生成前端唯一 turnId（错误状态按轮关联）
    const turnId = useTurnStore.getState().startTurn();

    useNodeProgress.getState().setActiveMessage(messages.length.toString());

    // 记录未完成回合（SSE 断开后重开可手动断点续传）
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const lastUserText = (lastUser?.parts ?? [])
      .map((p) => (typeof p === "object" && p !== null && "text" in p && typeof p.text === "string" ? p.text : ""))
      .join("");
    usePendingTurnStore.getState().setPending({
      userText: lastUserText,
      sentAt: Date.now(),
      conversationId: getConversationId() ?? undefined
    });
    debugLog.log("[pending-turn] set at sendMessages", { userText: lastUserText, conversationId: getConversationId() ?? undefined });

    // 识别页面总结意图：消息带显式 marker，或输入文本包含关键词（判定在 domain/summary）
    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user");
    const lastUserMetadata = lastUserMessage?.metadata as { custom?: { type?: string } } | undefined;
    const isSummaryTurn = isSummaryRequest(lastUserText, lastUserMetadata?.custom?.type);

    try {
      // 消息格式转换
      const modelMessages = await convertToModelMessages(messages);
      // 发送前消息变换（strip tool-call → 补 tool-result → 去 assistant → 截断最后 user）
      const filteredModelMessages = prepareModelMessages(modelMessages);

      // 工具定义（由装配层注入，本层不依赖业务 toolkit）
      const tools = this.deps.toolSchemas;

      // 创建停止控制器，只控制 fetch 层，不影响 streamText 的状态管理
      _stopController = new AbortController();
      setStopSignal(_stopController.signal);

      const result = streamText({
        model: difyProvider("dify-chat", {
          apiKey: DIFY_CONFIG.API_KEY,
          responseMode: "streaming" as const,
          injectToolsPrompt: false,
          inputs: this.deps.buildInputs()
        }),
        messages: filteredModelMessages,
        tools,
        abortSignal,
        headers: {
          "chat-id": getConversationId() ?? "",
          "user-id": getVisitorId(),
          ...(headers as Record<string, string>)
        }
      });

      // 管道串联：去重 → 日志 → 响应ID捕获 → UIMessageChunk 流
      const logTransform = createLogTransform(debugLog);
      const dedupStream = result.stream.pipeThrough(createDedupTransform(debugLog));
      const dedupLogStream = dedupStream.pipeThrough(logTransform);

      // 捕获 response-metadata（UIMessage ID = dify message_id 用于 feedback API）
      let capturedResponseId: string | undefined;
      const idCaptureStream = dedupLogStream.pipeThrough(
        new TransformStream<TextStreamPart<any>, TextStreamPart<any>>({
          transform(chunk, controller) {
            const c = chunk as unknown as { type: string; id?: string };
            // 注：workflow_run_id 已在 provider.ts 从原始 SSE 事件捕获（此处 part 无该字段）
            if (c.type === "start" && c.id) {
              capturedResponseId = c.id;
              // 绑定 messageId → turnId（渲染侧 ErrorPanel 通过 messageId 查 turnId）
              useTurnStore.getState().bindMessageId(c.id, turnId);
            }
            controller.enqueue(chunk);
          }
        })
      );

      const uiMessageStream = toUIMessageStream({
        stream: idCaptureStream,
        // 页面总结请求 → 在回复消息 metadata 注入 pageSummary 标记（前端据此渲染询价卡片）
        messageMetadata: isSummaryTurn ? () => ({ custom: { [METADATA_PAGE_SUMMARY]: true } }) : undefined
      });

      // 异步提取并保存 conversationId 和 messageId 映射
      result.finalStep.then(
        (step) => {
          const difyWorkflowData = step.providerMetadata?.difyWorkflowData as { conversationId?: string; messageId?: string } | undefined;
          const conversationId = difyWorkflowData?.conversationId;
          if (conversationId) {
            setConversationId(conversationId);
            saveToHistory(conversationId, "");
          }
          const difyMessageId = difyWorkflowData?.messageId;
          debugLog.log("[conversationId] extraction:", conversationId, difyMessageId, capturedResponseId);
          if (difyMessageId && capturedResponseId) {
            useDifyMessageStore.getState().setDifyId(capturedResponseId, difyMessageId);
          }
          // 新消息完成时计数（用于最小化时 FAB 角标）
          useNewMessageStore.getState().increment();
          // 本轮正常入库，清除断点续传凭证（重开时走历史恢复）
          usePendingTurnStore.getState().clearPending();
          debugLog.log("[pending-turn] cleared at finalStep (completed)");
        },
        (err) => {
          const isUserCancel = err instanceof Error && (err.name === "AbortError" || err.name === "AI_NoOutputGeneratedError");
          if (isUserCancel) return;
          const errorText = err instanceof Error ? err.message : "Request failed, please try again later";
          debugLog.error("[conversationId] extraction failed:", err);
          useTurnStore.getState().setError(turnId, errorText);
        }
      );

      return uiMessageStream;
    } catch (err) {
      const isUserCancel = err instanceof Error && (err.name === "AbortError" || err.name === "AI_NoOutputGeneratedError");
      if (isUserCancel) {
        useNodeProgress.getState().complete();
        debugLog.log("sendMessages cancelled by user");
        return createErrorStream("");
      }
      const errorText = err instanceof Error ? err.message : "Request failed, please try again later";
      debugLog.error("sendMessages error:", errorText);
      useTurnStore.getState().setError(turnId, errorText);
      return createErrorStream(`[Error] ${errorText}`);
    }
  }

  async reconnectToStream(): Promise<ReadableStream<UIMessageChunk> | null> {
    // 暂不支持断线重连
    return null;
  }
}
