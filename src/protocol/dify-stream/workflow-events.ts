// Dify workflow 事件领域（续传事件判定，纯函数，无任何 import）
// message_replace → reset(以完整消息为基线替换，防止续传重放重复)
// message → delta(追加增量片段)
// message_end / workflow_finished → finished(本轮结束)
// 其余事件/未知 → 无副作用

export interface WorkflowEventOutcome {
  readonly finished: boolean;
  readonly reset?: string;
  readonly delta?: string;
}

export const reduceWorkflowEvent = (event: string, answer: string): WorkflowEventOutcome => {
  if (event === "message_replace") return { finished: false, reset: answer };
  if (event === "message") return { finished: false, delta: answer };
  if (event === "message_end" || event === "workflow_finished") return { finished: true };
  return { finished: false };
};