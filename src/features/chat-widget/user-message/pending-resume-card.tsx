// 断点续传卡片：渲染在"未完成回合"幽灵用户消息下方
// 未中断回合存在 workflowRunId → 手动 "Resume reply" 启动续传，实时展示回复文本
// 续传完成 → 清 pending + 触发线程重建（拉完整历史）

import { Button } from "@heroui/react";
import { Ripple } from "m3-ripple";
import { type FC } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ICONS } from "@/constants/icon";
import { useResumePendingTurn } from "@/hooks/use-pending-turn";
import { MARKDOWN_COMPONENTS } from "@/components/assistant-ui/elements/markdown-components";

const PendingResumeCard: FC = () => {
  const { pending, state, startResume } = useResumePendingTurn();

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
      {showText &&
        (state.status === "done" ? (
          // 已完成：完整文本走 Markdown 渲染（粗体/标题/列表/代码块生效）
          <div className="rounded-2xl rounded-bl-sm bg-(--ai-foreground)/80 px-4 py-2.5 text-sm text-(--ai-background) leading-relaxed shadow-sm backdrop-blur-sm">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>{state.text}</ReactMarkdown>
          </div>
        ) : (
          // 流式中：纯文本逐段 reveal，避免半截 markdown 语法闪烁
          <div className="whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-(--ai-foreground)/80 px-4 py-2.5 text-sm text-(--ai-background) shadow-sm backdrop-blur-sm">
            {state.text}
            {state.status === "resuming" && <span className="ml-0.5 animate-pulse">|</span>}
          </div>
        ))}
      <div className="mt-2 flex items-center gap-2 pb-4">
        {state.status === "idle" && (
          <Button
            size="sm"
            onPress={() => void startResume()}
            className="gap-1.5 rounded-lg bg-(--ai-primary) pl-3 pr-4 text-(--ai-primary-content) hover:bg-(--ai-primary)/90 mb-4">
            <ICONS.resume size={13} className="shrink-0" />
            Resume reply
            <Ripple />
          </Button>
        )}
        {state.status === "resuming" && (
          <span className="flex items-center gap-1.5 text-xs text-(--ai-foreground)/60">
            <ICONS.resume size={13} className="animate-spin" />
            Resuming reply…
          </span>
        )}
        {state.status === "failed" && (
          <span className="text-xs text-(--ai-foreground)/70">{state.error ?? "Resume failed"} — You can ask your question again.</span>
        )}
      </div>
    </div>
  );
};

export default PendingResumeCard;
