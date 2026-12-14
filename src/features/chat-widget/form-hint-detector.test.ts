// 浮标定位纯函数测试
// 覆盖：字段内光标跟随 / 右缘裁剪 / 下方空间不足切上方 / 视口左右边缘裁剪

import { describe, expect, it } from "vitest";
import { computeHintPosition, type HintAnchor } from "./form-hint-detector";

// 与 HINT_SIZE_W_PX/HINT_H/OFFSET/PAD 及原始实现对齐的测试常量
const W = 120;
const H = 30;
const OFFSET = 12;
const PAD = 4;
const VW = 1000;

const anchor = (overrides: Partial<HintAnchor>): HintAnchor => ({
  fieldLeft: 100,
  fieldTop: 200,
  fieldRight: 600,
  fieldBottom: 260,
  cursorLeft: 300,
  cursorTop: 210,
  viewportWidth: VW,
  ...overrides
});

describe("computeHintPosition", () => {
  it("字段内光标下方空间足够 → 跟随光标，水平让出 OFFSET", () => {
    const { x, y } = computeHintPosition(anchor({}));
    expect(x).toBe(Math.max(100 + OFFSET, Math.min(300, 600 - W))); // 300
    expect(y).toBe(210 + OFFSET); // 222 < 260 - 30 → 光标下方
  });

  it("光标贴近字段右缘 → 水平夹在 fieldRight - HINT_W", () => {
    const { x } = computeHintPosition(anchor({ cursorLeft: 590 }));
    expect(x).toBe(600 - W); // 480
  });

  it("光标下方空间不足 → 切到字段上方", () => {
    const { y } = computeHintPosition(anchor({ cursorTop: 250 }));
    expect(y).toBe(200 - H); // 250 + 12 > 260 - 30 → 字段上方
  });

  it("字段左缘滑出视口 → 视口左裁剪到 PAD", () => {
    const { x } = computeHintPosition(anchor({ fieldLeft: -20, cursorLeft: 2 }));
    expect(x).toBe(PAD); // 4
  });

  it("字段宽出视口右缘 → 视口右裁剪到 VW - HINT_W - PAD", () => {
    const { x } = computeHintPosition(anchor({ fieldRight: 1100, cursorLeft: 1050 }));
    expect(x).toBe(VW - W - PAD); // 876（字段内 → 980，再被视口夹到 876）
  });

  it("y 下界不为负 → 裁到 PAD", () => {
    const { y } = computeHintPosition(anchor({ fieldTop: -10, fieldBottom: 50, cursorTop: -100 }));
    expect(y).toBe(PAD); // 4
  });
});