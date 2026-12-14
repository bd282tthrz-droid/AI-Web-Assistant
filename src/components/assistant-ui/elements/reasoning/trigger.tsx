"use client";

import { useEffect, useRef } from "react";
import { ChevronDownIcon } from "lucide-react";
import { BrainIcon, type BrainIconHandle } from "@/components/ui/brain";
import { CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/utils/cn";

type ReasoningTriggerProps = React.ComponentProps<typeof CollapsibleTrigger> & {
  active?: boolean;
  duration?: number;
};

// 触发按钮：思考中时大脑图标动画 + label 流光，折叠态箭头旋转
export const ReasoningTrigger = ({ active, duration, className, ...props }: ReasoningTriggerProps) => {
  const brainRef = useRef<BrainIconHandle>(null);
  const durationText = duration ? ` (${duration}s)` : "";

  useEffect(() => {
    if (active) {
      brainRef.current?.startAnimation();
    } else {
      brainRef.current?.stopAnimation();
    }
  }, [active]);

  return (
    <CollapsibleTrigger
      data-slot="reasoning-trigger"
      className={cn(
        "aui-reasoning-trigger group/trigger text-muted-foreground hover:text-(--ai-primary) flex max-w-[75%] origin-left items-center gap-2 py-1.5 text-sm transition-[color,scale] active:scale-[0.98]",
        className
      )}
      {...props}>
      <BrainIcon ref={brainRef} size={16} data-slot="reasoning-trigger-icon" className="aui-reasoning-trigger-icon size-4 shrink-0" />
      <span
        data-slot="reasoning-trigger-label"
        className={cn("aui-reasoning-trigger-label-wrapper inline-block leading-none tabular-nums", active && "shimmer motion-reduce:animate-none")}>
        Reasoning{durationText}
      </span>
      <ChevronDownIcon
        data-slot="reasoning-trigger-chevron"
        className={cn(
          "aui-reasoning-trigger-chevron mt-0.5 size-4 shrink-0",
          "transition-transform duration-(--animation-duration) ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          "-rotate-90",
          "group-data-open/trigger:rotate-0",
          "group-data-panel-open/trigger:rotate-0"
        )}
      />
    </CollapsibleTrigger>
  );
};