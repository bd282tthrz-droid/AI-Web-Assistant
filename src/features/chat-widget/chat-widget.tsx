import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import FabButton from "./fab-button";
import ChatDialogPanel from "./chat-dialog-panel";
import FormHint from "./form-hint";
import { FormFillProvider } from "./form-fill-context";
import { QueryProvider } from "@/providers/QueryProvider";
import { useNewMessageStore } from "@/services/dify/new-message-store";
import type { FC, CSSProperties } from "react";
import { createDebugLogger } from "@/utils/debug-log";
import { APP_ENV } from "@/constants/api";
import { getTheme } from "@/constants/theme";

// 聊天 Widget 顶层容器 - 管理 FAB + 对话框的打开/关闭/最小化状态 + 表单提示
const debugLog = createDebugLogger("[chat-widget]");
const ChatWidget: FC = () => {
  const [isOpen, setIsOpen] = useState(!APP_ENV.IS_DEV);
  const [isMinimized, setIsMinimized] = useState(false);
  const [pendingFormType, setPendingFormType] = useState<string | null>(null);
  const [formFillSeq, setFormFillSeq] = useState(0);
  const badgeCount = useNewMessageStore((s) => s.count);

  const handleToggle = useCallback(() => {
    debugLog.log("load");
    if (isMinimized) {
      useNewMessageStore.getState().reset();
      setIsMinimized(false);
      return;
    }
    setIsOpen((prev) => !prev);
  }, [isMinimized]);

  const handleFormOpen = useCallback((formType?: string) => {
    useNewMessageStore.getState().reset();
    setPendingFormType(formType ?? null);
    // 每次点击递增触发序号，保证重复点击同一类型也能触发 composer 预填充
    setFormFillSeq((s) => s + 1);
    setIsMinimized(false);
    setIsOpen(true);
  }, []);

  const handleMinimize = useCallback(() => {
    setIsMinimized(true);
  }, []);

  const handleClose = useCallback(() => {
    useNewMessageStore.getState().reset();
    setIsMinimized(false);
    setIsOpen(false);
    // 无论是否填写邮箱都保留会话 ID，下次打开可恢复历史
  }, []);

  // 主题色 CSS 变量（通过 data-assistant-theme 可覆盖，未配置时回退默认）
  const theme = getTheme();
  const themeVars = {
    "--ai-primary": theme.primary,
    "--ai-primary-content": theme.onPrimary,
    "--ai-background": theme.background,
    "--ai-foreground": theme.foreground,
    "--ai-muted": theme.muted
  } as CSSProperties;

  return (
    <div style={themeVars}>
      <QueryProvider>
      {/* 浮动按钮 */}

      <FabButton isOpen={isOpen && !isMinimized} onToggle={handleToggle} badgeCount={badgeCount} />
      {/* 核心已加载后，仅显示表单悬停提示（页面鼠标/搜索框 tag 均已取消） */}
      <FormHint onOpen={handleFormOpen} />
      {/* 正文悬停总结浮标已移除：用户在输入框发送含总结关键词的文本时触发 */}
      {/* 对话框 - 最小化时不卸载，仅 hidden */}
      <AnimatePresence>
        {(isOpen || isMinimized) && (
          <motion.div
            className={`chat-dialog-glass flex h-dvh w-[min(380px,100vw)] flex-col overflow-hidden border border-white/15 bg-(--ai-background)/80 shadow-2xl shadow-black/30 backdrop-blur-2xl z-10 max-[480px]:w-full max-[480px]:max-w-none max-[480px]:rounded-none${
              isMinimized ? " hidden" : ""
            }`}
            style={{ transformOrigin: "bottom right" }}
            initial={{ opacity: 0, scale: 0.5, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: 40 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}>
            <FormFillProvider value={{ label: pendingFormType, seq: formFillSeq }}>
              <ChatDialogPanel onClose={handleClose} onMinimize={handleMinimize} />
            </FormFillProvider>
          </motion.div>
        )}
      </AnimatePresence>
      </QueryProvider>
    </div>
  );
};

export default ChatWidget;
