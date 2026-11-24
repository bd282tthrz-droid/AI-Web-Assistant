// 消息反馈领域类型（纯 TS，无依赖）
// 供组件（message-actions）与 store（dify-message-store）等各层共享，避免交叉引用
export type Reaction = "up" | "down" | null;