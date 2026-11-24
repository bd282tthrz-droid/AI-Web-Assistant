import { motion, AnimatePresence } from "framer-motion";
import { ThreadPrimitive } from "@assistant-ui/react";
import { useState, type FC } from "react";
import { getSuggestions } from "@/constants/suggestion";
import { createDebugLogger } from "@/utils/debug-log";
import InquiryFormCard from "./inquiry-form-card";

interface SuggestionListProps {
  readonly visible: boolean;
}
const debugLog = createDebugLogger("[suggestion-list]");
const SuggestionList: FC<SuggestionListProps> = ({ visible }) => {
  const [inquiryOpen, setInquiryOpen] = useState(false);
  debugLog.log("[SuggestionList]", visible);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="pointer-events-auto mt-2 flex w-full flex-col gap-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: "easeOut" }}>
          {/* 固定询价入口：不随站点自定义建议变化，始终保留 */}
          <button
            onClick={() => setInquiryOpen((v) => !v)}
            className="rounded-lg bg-(--ai-primary) px-6 py-2 text-left text-sm text-(--ai-primary-content) shadow-sm transition-colors hover:bg-(--ai-primary)/90 cursor-pointer">
            💬 Inquiry
          </button>
          <AnimatePresence>
            {inquiryOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}>
                <InquiryFormCard onClose={() => setInquiryOpen(false)} />
              </motion.div>
            )}
          </AnimatePresence>
          {getSuggestions().map((suggestion) => (
            <ThreadPrimitive.Suggestion
              key={suggestion.prompt}
              className="rounded-lg border border-(--ai-foreground)/40 bg-(--ai-foreground)/20 px-6 py-1 text-sm text-(--ai-foreground)/80 backdrop-blur-sm hover:bg-(--ai-foreground)/30 cursor-pointer transition-colors"
              prompt={suggestion.prompt}
              send>
              {suggestion.title}
            </ThreadPrimitive.Suggestion>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SuggestionList;
