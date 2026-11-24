import { Button } from "@heroui/react";
import { Ripple } from "m3-ripple";
import { AiAssistantIcon } from "@/components/ui/ai-assistant-icon";
import { ICONS } from "@/constants/icon";
import ChatDialog from "./chat-dialog";
import { usePendingTurnStore } from "@/services/dify/pending-turn-store";
import type { FC } from "react";
import { createDebugLogger } from "@/utils/debug-log";

interface ChatDialogPanelProps {
  readonly onClose: () => void;
  readonly onMinimize: () => void;
}
const debugLog = createDebugLogger("[chat-dialog-panel]");
// 对话框面板 - header + 对话内容
// 不包含动画逻辑，由父组件 chat-widget 控制出现/消失动画
const ChatDialogPanel: FC<ChatDialogPanelProps> = ({ onClose, onMinimize }) => {
  debugLog.log("load");
  // 断点续传完成后：restartEpoch 变化 → ChatDialog 重挂，从完整历史重建线程
  const restartEpoch = usePendingTurnStore((s) => s.restartEpoch);
  return (
    <>
      <header className="flex items-center justify-between border-b border-white/10 bg-(--ai-background)/40 px-4 py-3 backdrop-blur-lg">
        <div className="flex items-center gap-2">
          <AiAssistantIcon size={20} className="text-(--ai-foreground)" />
          <h2 className="text-sm font-semibold text-(--ai-foreground)">AI Assistant</h2>
        </div>
        <div className="flex items-center gap-1">
          <Button isIconOnly variant="ghost" size="sm" onPress={onMinimize} aria-label="Minimize" className="text-(--ai-foreground) hover:bg-(--ai-primary)/20">
            <ICONS.minus size={16} />
            <Ripple />
          </Button>
          <Button isIconOnly variant="ghost" size="sm" onPress={onClose} aria-label="Close dialog" className="text-(--ai-foreground) hover:bg-(--ai-primary)/20">
            <ICONS.close size={16} />
            <Ripple />
          </Button>
        </div>
      </header>
      <div className="flex-1 overflow-hidden">
        <ChatDialog key={restartEpoch} />
      </div>
    </>
  );
};

export default ChatDialogPanel;
