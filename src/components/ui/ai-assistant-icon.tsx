"use client";

import type { Variants } from "motion/react";
import { motion } from "motion/react";
import type { SVGAttributes } from "react";

import { cn } from "@/utils/cn";

export interface AiAssistantIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

interface AiAssistantIconProps extends SVGAttributes<SVGSVGElement> {
  size?: number;
}

const SPARKLE_VARIANTS: Variants = {
  animate: {
    // 仅呼吸光晕（透明度 + 缩放），不旋转
    opacity: [0.8, 0.4, 0.8],
    scale: [1, 1.2, 1],
    transition: {
      opacity: { duration: 2, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" },
      scale: { duration: 2, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }
    }
  }
};

const AiAssistantIcon: React.FC<AiAssistantIconProps> = ({ className, size = 28, ...props }) => {
  return (
    <svg
      className={cn(className)}
      fill="none"
      height="1em"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width="1em"
      style={{ fontSize: size }}
      xmlns="http://www.w3.org/2000/svg"
      {...props}>
      {/* 四角星芒（AI 标记）——缓慢旋转 + 呼吸光晕 */}
      <motion.path
        animate="animate"
        d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"
        style={{ transformOrigin: "12px 12px" }}
        variants={SPARKLE_VARIANTS}
      />
    </svg>
  );
};

AiAssistantIcon.displayName = "AiAssistantIcon";

export { AiAssistantIcon };
