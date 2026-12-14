// 表单悬停浮标状态 hook
// 管理 hint 位置 state 与两段原生事件绑定（document 委托 + 浮标自身事件，Shadow DOM 兼容）
// 组件只消费 hint/hintRef 做渲染，状态更新逻辑全部收口在此

import { useEffect, useRef, useState, type RefObject } from "react";
import { computeHintPosition, detectFormType, FORM_SELECTORS, type HintPosition } from "./form-hint-detector";

// 延时隐藏间隔（给用户从字段移动到浮标的时间）
const HIDE_DELAY_MS = 300;

interface UseFormHintOptions {
  readonly onOpen: (formType?: string) => void;
}

interface UseFormHintResult {
  readonly hint: HintPosition | null;
  readonly hintRef: RefObject<HTMLDivElement | null>;
}

export const useFormHint = ({ onOpen }: UseFormHintOptions): UseFormHintResult => {
  const [hint, setHint] = useState<HintPosition | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const currentFieldRef = useRef<HTMLElement | null>(null);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // document mouseover/mouseout 委托检测表单字段
  useEffect(() => {
    const onMouseOver = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!el?.matches?.(FORM_SELECTORS)) return;

      // 搜索框字段不显示 tag，其余表单字段显示 Auto-fill
      if (detectFormType(el) === "search") return;

      currentFieldRef.current = el;
      const rect = el.getBoundingClientRect();
      setHint(
        computeHintPosition({
          fieldLeft: rect.left,
          fieldTop: rect.top,
          fieldRight: rect.right,
          fieldBottom: rect.bottom,
          cursorLeft: e.clientX,
          cursorTop: e.clientY,
          viewportWidth: window.innerWidth
        })
      );

      if (leaveTimerRef.current !== null) {
        clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (!el?.matches?.(FORM_SELECTORS)) return;

      // 延时隐藏（给用户移动到浮标的时间）
      leaveTimerRef.current = setTimeout(() => {
        setHint(null);
        currentFieldRef.current = null;
      }, HIDE_DELAY_MS);
    };

    document.addEventListener("mouseover", onMouseOver);
    document.addEventListener("mouseout", onMouseOut);
    return () => {
      document.removeEventListener("mouseover", onMouseOver);
      document.removeEventListener("mouseout", onMouseOut);
      if (leaveTimerRef.current !== null) clearTimeout(leaveTimerRef.current);
    };
  }, []);

  // 浮标元素事件 - 原生 DOM 绑定（Shadow DOM 兼容）
  useEffect(() => {
    const el = hintRef.current;
    if (!el || !hint) return;

    const onEnter = () => {
      if (leaveTimerRef.current !== null) {
        clearTimeout(leaveTimerRef.current);
        leaveTimerRef.current = null;
      }
    };

    const onLeave = () => {
      leaveTimerRef.current = setTimeout(() => {
        setHint(null);
        currentFieldRef.current = null;
      }, HIDE_DELAY_MS);
    };

    const onClick = () => {
      if (!currentFieldRef.current) return;
      setHint(null);
      currentFieldRef.current = null;
      onOpen("form");
    };

    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);
    el.addEventListener("click", onClick);

    return () => {
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
      el.removeEventListener("click", onClick);
    };
  }, [hint, onOpen]);

  return { hint, hintRef };
};