// 建议按钮列表组件
// 在每条助手消息末尾渲染推荐建议，点击后直接发送新对话
// 首部固定 Inquiry 入口（不随站点自定义建议变化），点击展开询价表单卡片

import { useCallback, useState, type FC } from "react";
import { useAui } from "@assistant-ui/store";
import { motion, AnimatePresence } from "framer-motion";
import { getSuggestions } from "@/constants/suggestion";
import InquiryFormCard from "../chat-dialog/inquiry-form-card";

const SuggestionButtons: FC = () => {
  const aui = useAui();
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const handleSuggestion = useCallback(
    (prompt: string) => {
      aui.thread.append({ content: [{ type: "text", text: prompt }] });
    },
    [aui],
  );

  return (
    <div className="flex flex-col">
      {/* 固定询价入口：始终保留 */}
      <button
        onClick={() => setInquiryOpen((v) => !v)}
        className="mt-2 w-full rounded-lg bg-(--ai-primary) px-3 py-2 text-left text-sm text-(--ai-primary-content) shadow-sm transition-colors hover:bg-(--ai-primary)/90 cursor-pointer">
        💬 Inquiry
      </button>
      <AnimatePresence>
        {inquiryOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}>
            <div className="mt-2">
              <InquiryFormCard onClose={() => setInquiryOpen(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {getSuggestions().map((suggestion) => (
        <button
          key={suggestion.prompt}
          onClick={() => handleSuggestion(suggestion.prompt)}
          className="mt-2 w-full rounded-lg border border-(--ai-background)/20 bg-(--ai-foreground)/40 px-3 py-2 text-sm text-(--ai-background)/70 hover:bg-(--ai-muted)/50 cursor-pointer transition-colors text-left">
          {suggestion.title}
        </button>
      ))}
    </div>
  );
};

export default SuggestionButtons;