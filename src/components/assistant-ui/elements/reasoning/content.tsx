"use client";

import { useContext } from "react";
import { CollapsibleContent } from "@/components/ui/collapsible";
import { cn } from "@/utils/cn";
import { ReasoningFade } from "./fade";
import { ReasoningPreviewContext } from "./root";

type ReasoningContentProps = React.ComponentProps<typeof CollapsibleContent>;

// 可折叠内容面板：展开/收起动画 + 上下边缘渐隐
export const ReasoningContent = ({ className, children, ...props }: ReasoningContentProps) => {
  const isPreview = useContext(ReasoningPreviewContext);

  return (
    <CollapsibleContent
      data-slot="reasoning-content"
      className={cn(
        "aui-reasoning-content text-muted-foreground relative overflow-hidden text-sm outline-none",
        "group/collapsible-content ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:animate-none",
        "data-closed:animate-collapsible-up",
        "data-open:animate-collapsible-down",
        "data-closed:fill-mode-forwards",
        "data-closed:pointer-events-none",
        "[--tw-duration:var(--animation-duration)]",
        className
      )}
      {...props}>
      <ReasoningFade side="top" />
      {children}
      {isPreview ? <ReasoningFade /> : null}
    </CollapsibleContent>
  );
};