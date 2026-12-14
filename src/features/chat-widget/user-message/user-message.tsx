import { memo, type FC } from "react";
import { MessagePrimitive } from "@assistant-ui/react";
import { useActionBarCopy } from "@assistant-ui/core/react";
import { useAuiState } from "@assistant-ui/store";
import { MessageActions } from "@/components/elements/message-actions";
import { MessageContent } from "@/features/chat-widget/message-content";
import PendingResumeCard from "./pending-resume-card";

const UserMessage: FC = () => {
  const { copy, isCopied } = useActionBarCopy({
    copyToClipboard: async (text: string) => {
      await navigator.clipboard.writeText(text);
    }
  });
  // 未完成回合（断点续传）幽灵消息 → 下方渲染恢复卡片
  const isPending = useAuiState((s) => s.message.metadata?.custom?.isPending === true);

  return (
    <MessagePrimitive.Root className="flex flex-col items-end mt-6">
      <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-(--ai-primary)/85 px-4 py-2.5 text-sm text-(--ai-primary-content) shadow-sm backdrop-blur-sm">
        <MessageContent />
      </div>
      <MessageActions className="justify-end text-(--ai-foreground)" copied={isCopied} helpful={false} onCopy={copy} />
      {isPending && <PendingResumeCard />}
    </MessagePrimitive.Root>
  );
};

export default memo(UserMessage);
