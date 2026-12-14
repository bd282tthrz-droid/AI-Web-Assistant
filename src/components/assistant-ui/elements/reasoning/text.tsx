"use client";

import { useContext, useEffect, useRef } from "react";
import { cn } from "@/utils/cn";
import { ReasoningPreviewContext } from "./root";

type ReasoningTextProps = React.ComponentProps<"div">;

// 滚动内容区：流式预览时自动钉在底部，用户向上滚动则暂停跟随
export const ReasoningText = ({ className, children, ...props }: ReasoningTextProps) => {
  const isPreview = useContext(ReasoningPreviewContext);
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPreview) return;
    const scrollEl = scrollRef.current;
    const contentEl = contentRef.current;
    if (!scrollEl || !contentEl) return;

    let pinned = true;
    let lastScrollTop = scrollEl.scrollTop;
    let lastScrollHeight = scrollEl.scrollHeight;
    const isAtBottom = () =>
      Math.abs(scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight) <= 1 || scrollEl.scrollHeight <= scrollEl.clientHeight;

    const scrollToBottom = () => {
      if (!pinned) return;
      scrollEl.scrollTop = scrollEl.scrollHeight;
    };
    // 用户意图判定：仅向上且滚动高度未变视为离开底部；钉在底部重置为跟随
    const onScroll = () => {
      const leftBottom = scrollEl.scrollTop < lastScrollTop && scrollEl.scrollHeight === lastScrollHeight;
      if (isAtBottom() || !leftBottom) {
        pinned = true;
        return;
      }
      pinned = false;
    };

    scrollToBottom();
    scrollEl.addEventListener("scroll", onScroll);
    const observer = new ResizeObserver(scrollToBottom);
    observer.observe(contentEl);
    return () => {
      scrollEl.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [isPreview]);

  return (
    <div
      ref={scrollRef}
      data-slot="reasoning-text"
      className={cn(
        "aui-reasoning-text relative z-0 max-h-64 overflow-y-auto custom-scrollbar ps-6 pt-2 pb-2 leading-relaxed text-pretty",
        "transform-gpu transition-[transform,opacity] ease-[cubic-bezier(0.32,0.72,0,1)]",
        "motion-reduce:animate-none",
        "group-data-open/collapsible-content:animate-in",
        "group-data-closed/collapsible-content:animate-out",
        "group-data-open/collapsible-content:fade-in-0",
        "group-data-closed/collapsible-content:fade-out-0",
        "group-data-open/collapsible-content:slide-in-from-top-4",
        "group-data-closed/collapsible-content:slide-out-to-top-4",
        "group-data-open/collapsible-content:blur-in-[2px]",
        "group-data-closed/collapsible-content:blur-out-[2px]",
        "group-data-open/collapsible-content:animation-duration-(--animation-duration)",
        "group-data-closed/collapsible-content:animation-duration-(--animation-duration)",
        className
      )}
      {...props}>
      <div ref={contentRef} className="aui-reasoning-text-content space-y-1">
        {children}
      </div>
    </div>
  );
};