// 表单字段/类型检测纯函数
// 供 FormHint 悬停提示使用：判断指针命中的元素是否为可提示表单字段，及其表单类型

export const FORM_SELECTORS = "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=checkbox]):not([type=radio]), textarea";

type FormType = "search" | "form";

// 匹配表单元素的关键词
const matchKeywords = (el: Element, keywords: readonly string[]): boolean => {
  const source = [
    (el as HTMLInputElement).name,
    (el as HTMLInputElement).type,
    el.id,
    el.className,
    el.getAttribute("placeholder"),
    el.getAttribute("aria-label")
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return keywords.some((k) => source.includes(k));
};

// 检测表单类型：搜索表单 vs 其他表单
export const detectFormType = (el: HTMLElement): FormType => {
  // 1. 输入框自身 type=search 或 role=search
  if ((el as HTMLInputElement).type === "search") return "search";
  if (el.closest("[role='search']")) return "search";

  // 2. 字段或祖先含 search 关键词
  if (matchKeywords(el, ["search"])) return "search";

  const form = el.closest("form");
  const formSource = form ? [form.className, form.id, form.getAttribute("role")].filter(Boolean).join(" ").toLowerCase() : "";
  if (formSource.includes("search")) return "search";

  // 3. form 内只有一个非隐藏输入 → 搜索
  if (form) {
    const inputs = Array.from(form.querySelectorAll(FORM_SELECTORS));
    if (inputs.length <= 1) return "search";
  }

  return "form";
};

// ── 浮标定位（纯几何计算，不依赖 DOM） ──

// 浮标自身尺寸与边距（视口裁剪计算用）
const HINT_SIZE_W_PX = 120;
const HINT_SIZE_H_PX = 30;
const FIELD_CURSOR_OFFSET_PX = 12;
const VIEWPORT_PAD_PX = 4;

export interface HintPosition {
  readonly x: number;
  readonly y: number;
}

export interface HintAnchor {
  readonly fieldLeft: number;
  readonly fieldTop: number;
  readonly fieldRight: number;
  readonly fieldBottom: number;
  readonly cursorLeft: number;
  readonly cursorTop: number;
  readonly viewportWidth: number;
}

// 计算浮标位置：优先显示在字段内光标下方，空间不足切换到字段上方；视口左右边缘裁剪
export const computeHintPosition = (anchor: HintAnchor): HintPosition => {
  const { x, y } = positionHint({
    fieldLeft: anchor.fieldLeft,
    fieldTop: anchor.fieldTop,
    fieldRight: anchor.fieldRight,
    fieldBottom: anchor.fieldBottom,
    cursorLeft: anchor.cursorLeft,
    cursorTop: anchor.cursorTop,
    hintWidth: HINT_SIZE_W_PX,
    hintHeight: HINT_SIZE_H_PX,
    offset: FIELD_CURSOR_OFFSET_PX
  });

  return {
    x: clamp({ value: x, min: VIEWPORT_PAD_PX, max: anchor.viewportWidth - HINT_SIZE_W_PX - VIEWPORT_PAD_PX }),
    y: Math.max(VIEWPORT_PAD_PX, y)
  };
};

const clamp = ({ value, min, max }: { readonly value: number; readonly min: number; readonly max: number }): number =>
  Math.min(Math.max(value, min), max);

// 字段内水平跟随光标（下界让出 OFFSET，避免紧贴字段左边），垂直：下方空间不足 → 字段上方
// 与原始实现逐字一致：Math.max(fieldLeft+OFFSET, Math.min(cursorLeft, fieldRight-HINT_W))
const positionHint = (p: {
  readonly fieldLeft: number;
  readonly fieldTop: number;
  readonly fieldRight: number;
  readonly fieldBottom: number;
  readonly cursorLeft: number;
  readonly cursorTop: number;
  readonly hintWidth: number;
  readonly hintHeight: number;
  readonly offset: number;
}): HintPosition => {
  const x = Math.max(p.fieldLeft + p.offset, Math.min(p.cursorLeft, p.fieldRight - p.hintWidth));
  const y = p.cursorTop + p.offset < p.fieldBottom - p.hintHeight ? p.cursorTop + p.offset : p.fieldTop - p.hintHeight;
  return { x, y };
};