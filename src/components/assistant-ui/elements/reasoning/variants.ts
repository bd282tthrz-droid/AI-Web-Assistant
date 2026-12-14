// reasoning 变体定义 + 共享常量/类型
// 与 UI 组件解耦的纯声明模块，供 root/fade/trigger/content/text 复用

import { cva, type VariantProps } from "class-variance-authority";
import type { Collapsible } from "@/components/ui/collapsible";

export const ANIMATION_DURATION = 200;

export const reasoningVariants = cva("aui-reasoning-root mb-4 w-full", {
  variants: {
    variant: {
      outline: "rounded-lgpy-2",
      ghost: "",
      muted: "bg-muted/50 rounded-lg px-3 py-2"
    }
  },
  defaultVariants: {
    variant: "outline"
  }
});

export type ReasoningRootProps = Omit<React.ComponentProps<typeof Collapsible>, "open" | "onOpenChange"> &
  VariantProps<typeof reasoningVariants> & {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    defaultOpen?: boolean;
    /**
     * Whether the reasoning is currently streaming. While `true` the disclosure
     * is held open with a bottom-pinned live preview; when streaming ends it
     * returns to `defaultOpen`, and the first manual toggle takes over the
     * open/close state permanently. The live preview keeps following the newest
     * tokens while the disclosure is open during streaming, even after a manual
     * toggle, and pauses while the reader is scrolled up.
     */
    active?: boolean;
    /** Called right before the disclosure animates, on toggle and streaming transitions. */
    onAnimationStart?: () => void;
  };