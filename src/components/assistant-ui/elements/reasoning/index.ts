// reasoning 目录 Barrel 入口：对外保持与旧 reasoning.tsx 相同的导出面
// reasoning.aui 仍在 import "./reasoning"，路径不变由 TS 解析到本文件

export { ANIMATION_DURATION, reasoningVariants, type ReasoningRootProps } from "./variants";
export { ReasoningRoot } from "./root";
export { ReasoningFade } from "./fade";
export { ReasoningTrigger } from "./trigger";
export { ReasoningContent } from "./content";
export { ReasoningText } from "./text";