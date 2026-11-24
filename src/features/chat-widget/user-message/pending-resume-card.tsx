// 断点续传卡片：渲染在"未完成回合"幽灵用户消息下方
// 未中断回合存在 workflowRunId → 手动 "Resume reply" 启动续传，实时展示回复文本
// 续传完成 → 清 pending + 触发线程重建（拉完整历史）

import { Button } from "@heroui/react";
import { Ripple } from "m3-ripple";
import { type FC } from "react";
import { usePendingTurnResume } from "@/hooks/use-pending-turn";

const PendingResumeCard: FC = () => {
  const { pending, state, startResume } = usePendingTurnResume();

  if (!pending) return null;

  // 宽限：中断太早，未捕获到 workflow_run_id → 无法续传，提示重发
  if (!pending.workflowRunId) {
    return (
      <div className="mt-2 rounded-xl border border-dashed border-(--ai-foreground)/30 px-3 py-2 text-xs text-(--ai-foreground)/60">
        Reply was interrupted while running — please ask your question again.
      </div>
    );
  }

  const showText = state.text.length > 0;

  return (
    <div className="mt-2 w-full">
      {showText && (
        <div className="whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-(--ai-foreground)/80 px-4 py-2.5 text-sm text-(--ai-background) shadow-sm backdrop-blur-sm">
          {state.text}
          {state.status === "resuming" && <span className="ml-0.5 animate-pulse">|</span>}
        </div>
      )}
      <div className="mt-2 flex items-center gap-2">
        {state.status === "idle" && (
          <Button
            size="sm"
            onPress={() => void startResume()}
            className="bg-(--ai-primary) text-(--ai-primary-content) hover:bg-(--ai-primary)/90">
            Resume reply
            <Ripple />
          </Button>
        )}
        {state.status === "resuming" && <span className="text-xs text-(--ai-foreground)/60">Resuming reply…</span>}
        {state.status === "failed" && (
          <span className="text-xs text-(--ai-foreground)/70">
            {state.error ?? "Resume failed"} — You can ask your question again.
          </span>
        )}
      </div>
    </div>
  );
};

export default PendingResumeCard;