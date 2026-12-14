// 聊天 Widget 顶层容器 - 管理 FAB + 对话框的打开/关闭/最小化状态 + 表单提示
// 全部 UI 状态与动作收口在 useChatWidgetState，本组件只做编排 + 渲染

import { AnimatePresence, motion } from "framer-motion";
import { type CSSProperties, type FC, useMemo } from "react";
import FabButton from "./fab-button";
import ChatDialogPanel from "./chat-dialog-panel";
import FormHint from "./form-hint";
import { FormFillProvider } from "./form-fill-context";
import useChatWidgetState from "./use-chat-widget-state";
import { QueryProvider } from "@/providers/QueryProvider";
import { getTheme } from "@/constants/theme";

// 主题色 CSS 变量（读取全局 config，注入后恒定，模块级只算一次；通过 data-assistant-theme 可覆盖）
const THEME_VARS = {
  "--ai-primary": getTheme().primary,
  "--ai-primary-content": getTheme().onPrimary,
  "--ai-background": getTheme().background,
  "--ai-foreground": getTheme().foreground,
  "--ai-muted": getTheme().muted
} as CSSProperties;

const ChatWidget: FC = () => {
  const {
    isOpen,
    isMinimized,
    pendingFormType,
    formFillSeq,
    badgeCount,
    toggleWidget,
    openForm,
    minimizeWidget,
    closeWidget
  } = useChatWidgetState();

  // 表单预填充上下文值引用稳定化，避免每次渲染通知下游
  const formFillValue = useMemo(() => ({ label: pendingFormType, seq: formFillSeq }), [pendingFormType, formFillSeq]);

  return (
    <div style={THEME_VARS}>
      <QueryProvider>
        {/* 浮动按钮 */}
        <FabButton isOpen={isOpen && !isMinimized} onToggle={toggleWidget} badgeCount={badgeCount} />
        {/* 核心已加载后，仅显示表单悬停提示（页面鼠标/搜索框 tag 均已取消） */}
        <FormHint onOpen={openForm} />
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
              <FormFillProvider value={formFillValue}>
                <ChatDialogPanel onClose={closeWidget} onMinimize={minimizeWidget} />
              </FormFillProvider>
            </motion.div>
          )}
        </AnimatePresence>
      </QueryProvider>
    </div>
  );
};

export default ChatWidget;