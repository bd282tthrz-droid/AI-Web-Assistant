"use client";

import { createContext, useCallback, useLayoutEffect, useRef, useState } from "react";
import { Collapsible } from "@/components/ui/collapsible";
import { cn } from "@/utils/cn";
import { ANIMATION_DURATION, reasoningVariants, type ReasoningRootProps } from "./variants";

// 提供给 Content 判断是否为流式预览态（决定底部 fade 显隐）
export const ReasoningPreviewContext = createContext(false);

export const ReasoningRoot = ({ className, variant, open: controlledOpen, onOpenChange: controlledOnOpenChange, defaultOpen = false, active, onAnimationStart, children, ...props }: ReasoningRootProps) => {
  const [initialOpen] = useState(defaultOpen);
  const [userOpen, setUserOpen] = useState<boolean | null>(null);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : userOpen ?? (active || initialOpen);
  const isPreview = active === true && isOpen;

  const prevActiveRef = useRef(active);
  useLayoutEffect(() => {
    if (prevActiveRef.current === active) return;
    prevActiveRef.current = active;
    // 流式切换只在静止态折叠时动画展开；defaultOpen 时跨流式保持展开
    if (!isControlled && userOpen === null && !initialOpen) {
      onAnimationStart?.();
    }
  }, [active, isControlled, userOpen, initialOpen, onAnimationStart]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      onAnimationStart?.();
      if (!isControlled) {
        setUserOpen(open);
      }
      controlledOnOpenChange?.(open);
    },
    [onAnimationStart, isControlled, controlledOnOpenChange]
  );

  return (
    <Collapsible
      data-slot="reasoning-root"
      data-variant={variant}
      open={isOpen}
      onOpenChange={handleOpenChange}
      className={cn("group/reasoning-root", reasoningVariants({ variant, className }))}
      style={
        {
          "--animation-duration": `${ANIMATION_DURATION}ms`
        } as React.CSSProperties
      }
      {...props}>
      <ReasoningPreviewContext.Provider value={isPreview}>{children}</ReasoningPreviewContext.Provider>
    </Collapsible>
  );
};