"use client";

import type { ComponentProps } from "react";
import { CheckIcon, CopyIcon, EllipsisIcon, RefreshCwIcon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import { cn } from "@/utils/cn";
import type { Reaction } from "@/domain/feedback";
import { ghostButton, iconSwap, iconSwapIn, iconSwapOut } from "./surfaces";

export type { Reaction };

export interface MessageActionsProps extends Omit<ComponentProps<"div">, "children"> {
  copied: boolean;
  reaction?: Reaction;
  regenerating?: boolean;
  helpful?: boolean;
  onCopy: () => void;
  onReactionChange?: (reaction: Reaction) => void;
  onRegenerate?: () => void;
  onMore?: () => void;
}

export const MessageActions = ({
  copied,
  reaction,
  regenerating,
  onCopy,
  onReactionChange,
  onRegenerate,
  onMore,
  helpful = true,
  className,
  ...props
}: MessageActionsProps) => {
  const buttonClassName = cn(ghostButton, "size-7", className);

  return (
    <div data-slot="message-actions" className={cn("flex items-center gap-1", className)} {...props}>
      <button
        type="button"
        title="copy"
        aria-label={copied ? "Copied response" : "Copy response"}
        onClick={onCopy}
        className={cn(buttonClassName, "grid place-items-center", copied && "text-emerald-500")}>
        <CopyIcon className={cn(iconSwap, "size-3.5", copied ? iconSwapOut : iconSwapIn)} />
        <CheckIcon className={cn(iconSwap, "size-3.5", copied ? iconSwapIn : iconSwapOut)} />
      </button>
      {helpful && (
        <>
          <button
            type="button"
            title="helpful"
            aria-label="Mark response helpful"
            aria-pressed={reaction === "up"}
            onClick={() => onReactionChange?.(reaction === "up" ? null : "up")}
            className={cn(buttonClassName, reaction === "up" && "bg-foreground/[0.06] text-foreground/90 dark:bg-foreground/[0.09]")}>
            <ThumbsUpIcon className="size-3.5" />
          </button>
          <button
            type="button"
            title="unhelpful"
            aria-label="Mark response unhelpful"
            aria-pressed={reaction === "down"}
            onClick={() => onReactionChange?.(reaction === "down" ? null : "down")}
            className={cn(buttonClassName, reaction === "down" && "bg-foreground/[0.06] text-foreground/90 dark:bg-foreground/[0.09]")}>
            <ThumbsDownIcon className="size-3.5" />
          </button>
        </>
      )}
      {onReactionChange && (
        <button type="button" title="regenerate" aria-label="Regenerate response" onClick={onRegenerate} className={buttonClassName}>
          <RefreshCwIcon className={cn("size-3.5", regenerating && "animate-spin motion-reduce:animate-none")} />
        </button>
      )}

      {onMore && (
        <button type="button" title="more" aria-label="More response actions" onClick={onMore} className={buttonClassName}>
          <EllipsisIcon className="size-3.5" />
        </button>
      )}
    </div>
  );
}
