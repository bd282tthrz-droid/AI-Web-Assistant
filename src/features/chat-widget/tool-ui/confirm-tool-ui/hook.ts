// 确认工具面板逻辑
import { useState, useCallback, useMemo } from "react";
import type { ToolCallMessagePartProps } from "@assistant-ui/react";
import { ToolResponse } from "assistant-stream";
import type { ReadonlyJSONValue } from "assistant-stream/utils";
import { executeAction } from "@/features/action-executor/action-executor";
import type { ActionResult, ActionCall, AnchorContext } from "@/protocol/dom-actions/action-types";
import { usePortalTarget } from "@/embed/portal-context";

// 参数类型派生自 protocol 权威定义（ActionCall.params），两侧保持单一来源
export type ConfirmToolArgs = ActionCall["params"];

// tool name to English label mapping
const TOOL_LABEL_MAP: Record<string, string> = {
  click_element: "Click Element",
  navigate_to: "Navigate",
  batch_fill: "Batch Fill Form"
};

// 解析锚点上下文：外部 AI 输入为 JSON 字符串时安全解析，失败或非字符串则原样/降级
const parseAnchorContext = (value: AnchorContext | string | undefined): AnchorContext | undefined => {
  if (typeof value !== "string" || value === "") return value as AnchorContext | undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null ? (parsed as AnchorContext) : undefined;
  } catch {
    return undefined;
  }
};

// 构建 action description：按参数优先级（navigate → execute → click → operate → 兜底）
const describeAction = (args: ConfirmToolArgs): string => {
  if (args.url) return `Navigate to: ${args.url}`;
  if (args.data_attributes) return `Execute: ${args.data_attributes}`;
  const context = parseAnchorContext(args.anchor_context);
  if (context) return `Click: ${context.anchorText}`;
  if (args.text_match) return `Click: ${args.text_match}`;
  if (args.css_selector) return `Operate: ${args.css_selector}`;
  return "Perform page action";
};

// 批量填充的专属描述（不展示字段明细）
const describeBatchFill = (args: ConfirmToolArgs): string => {
  if (!args.fields || args.fields.length === 0) return describeAction(args);
  const labelNames = args.fields
    .map((f) => f.text_match ?? f.css_selector?.replace(/^[#.]/, "") ?? "field")
    .join(", ");
  return `Fill in the ${labelNames} with the provided details`;
};

export const useConfirmTool = (
  toolName: string,
  args: ConfirmToolArgs,
  addResult: ToolCallMessagePartProps<ConfirmToolArgs, ActionResult>["addResult"],
  result?: ActionResult
) => {
  const portalTarget = usePortalTarget();
  const [isOpen, setIsOpen] = useState(() => result === undefined);
  const [executing, setExecuting] = useState(false);
  // 本地执行结果（不依赖 adapter resume 流程，直接在前端显示）
  const [localResult, setLocalResult] = useState<ActionResult | null>(null);

  // 已有结果时返回结果信息（优先本地结果，其次 props result）
  const displayResult = localResult ?? result;
  const hasResult = displayResult !== undefined;
  const resultSuccess = displayResult?.success ?? false;
  const resultMessage = useMemo(() => {
    if (!displayResult) return "";
    return displayResult.success
      ? displayResult.message ?? "Operation completed"
      : displayResult.message ?? displayResult.error ?? "Operation failed";
  }, [displayResult]);

  // 构建 action description 文本
  const description = useMemo(() => {
    if (toolName === "batch_fill") return describeBatchFill(args);
    return describeAction(args);
  }, [args, toolName]);

  // 用户确认：立即关闭弹窗，异步执行 DOM 操作，结果本地显示
  const handleConfirm = useCallback(async () => {
    if (executing || hasResult) return;
    setExecuting(true);
    setIsOpen(false); // ← 立即销毁弹窗，不等 executeAction 完成

    try {
      const call = { tool: toolName, params: args } as ActionCall;
      const res = await executeAction(call);
      setLocalResult(res);
      // 通知 runtime 工具已完成（仅用于解除 thread 的 pending 状态，不触发额外流程）
      addResult(
        new ToolResponse({
          result: res,
          isError: !res.success,
          ...(res.data && { artifact: res.data as ReadonlyJSONValue })
        })
      );
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Action execution failed";
      const res: ActionResult = { success: false, error: "exception", message: errorMsg };
      setLocalResult(res);
      addResult(
        new ToolResponse({
          result: res,
          isError: true
        })
      );
    } finally {
      setExecuting(false);
    }
  }, [executing, hasResult, toolName, args, addResult]);

  // 用户取消：关闭弹窗，本地显示取消状态
  const handleCancel = useCallback(() => {
    setIsOpen(false);
    setLocalResult({ success: false, error: "user_cancelled", message: "User cancelled the operation" });
    addResult({ success: false, error: "user_cancelled", message: "User cancelled the operation" });
  }, [addResult]);

  // 点击遮罩 → 视为取消
  const handleBackdropClick = useCallback(() => {
    handleCancel();
  }, [handleCancel]);

  return {
    isOpen,
    hasResult,
    resultSuccess,
    resultMessage,
    description,
    executing,
    portalTarget,
    label: TOOL_LABEL_MAP[toolName] ?? "Confirm Action",
    handleConfirm,
    handleCancel,
    handleBackdropClick
  };
}