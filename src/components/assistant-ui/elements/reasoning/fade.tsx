"use client";

import { cn } from "@/utils/cn";

type ReasoningFadeProps = React.ComponentProps<"div"> & { side?: "top" | "bottom" };

// 内容上下边缘渐隐遮罩（流式预览时底部 fade 扫光随内容滚动而隐现）
export const ReasoningFade = ({ side = "bottom", className, ...props }: ReasoningFadeProps) => {
  if (side === "top") {
    return (
      <div
        data-slot="reasoning-fade"
        className={cn(
          "aui-reasoning-fade pointer-events-none absolute inset-x-0 top-0 z-10 h-8",
          "fade-in-0 animate-in",
          "animation-duration-(--animation-duration)",
          className
        )}
        {...props}
      />
    );
  }

  return (
    <div
      data-slot="reasoning-fade"
      className={cn(
        "aui-reasoning-fade pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8",
        "group-data-[variant=muted]/reasoning-root:bg-[linear-gradient(to_top,color-mix(in_oklab,var(--color-muted)_50%,var(--color-background)),transparent)]",
        "fade-in-0 animate-in",
        "animation-duration-(--animation-duration)",
        className
      )}
      {...props}
    />
  );
};