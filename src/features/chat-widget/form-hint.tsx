// 表单悬停提示组件（纯渲染）
// 状态更新逻辑全部在 useFormHint 中，本组件只消费 hint/hintRef 渲染浮标
// 核心已加载后，鼠标悬停「非搜索」表单字段显示 "✨ AI Auto-fill"；点击浮标 → 打开对话框 + 标记表单类型
// 搜索框字段悬停不显示 tag（检测逻辑见 form-hint-detector）

import { AnimatePresence, motion } from "framer-motion";
import { type FC } from "react";
import { useFormHint } from "./use-form-hint";

// 表单字段统一显示 Auto-fill 浮标（search 仅用于跳过判定，不再展示）
const HINT_LABEL = "✨ AI Auto-fill";

interface FormHintProps {
  readonly onOpen: (formType?: string) => void;
}

const FormHint: FC<FormHintProps> = ({ onOpen }) => {
  const { hint, hintRef } = useFormHint({ onOpen });

  return (
    <AnimatePresence>
      {hint && (
        <motion.div
          ref={hintRef}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 0.9, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ duration: 0.12 }}
          style={{
            position: "fixed",
            left: hint.x,
            top: hint.y,
            zIndex: 2147483646,
            cursor: "pointer",
            pointerEvents: "auto"
          }}
          className="select-none whitespace-nowrap rounded-md border border-(--ai-primary)/20 bg-white/90 px-2.5 py-1 text-sm text-(--ai-primary) shadow-sm backdrop-blur-sm">
          {HINT_LABEL}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default FormHint;