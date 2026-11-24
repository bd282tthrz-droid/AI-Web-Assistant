// 主题配置集中管理
// 生产环境可通过 script 标签 data-assistant-theme 覆盖主题色（fab-bootstrap 解析后写入 __web_assistant_config__.theme）
// 组件侧通过 CSS 变量 --ai-primary / --ai-primary-content / --ai-background / --ai-foreground / --ai-muted 消费；未配置时回退默认主题

export interface ThemeConfig {
  readonly primary: string; // 品牌主色（按钮 / 浮标 / 高亮）→ --ai-primary
  readonly onPrimary: string; // 主色上的文字色（原硬编码 text-white）→ --ai-primary-content
  readonly background: string; // 面板表面色（深色底）→ --ai-background
  readonly foreground: string; // 前景文字色（浅色文字）→ --ai-foreground
  readonly muted: string; // 次级文字 / 边框 / 悬停（原硬编码 #E2DED9）→ --ai-muted
}

// 默认主题（原硬编码色值，未配置时 UI 完全不变）
export const DEFAULT_THEME: ThemeConfig = {
  primary: "#FF641E",
  onPrimary: "#FFFFFF",
  background: "#3C5F32",
  foreground: "#F5D2AF",
  muted: "#E2DED9",
};

// 从全局配置读取主题，缺失字段回退默认
export const getTheme = (): ThemeConfig => {
  const config = (globalThis as unknown as Record<string, unknown>).__web_assistant_config__ as Record<string, unknown> | undefined;
  const theme = config?.theme as Partial<ThemeConfig> | undefined;
  return { ...DEFAULT_THEME, ...theme };
};