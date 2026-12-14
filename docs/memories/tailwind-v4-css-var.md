# 踩坑：Tailwind v4 消费 CSS 变量的任意值语法

**症状**：想把 `--ai-primary` 等主题变量用进 className，用 Tailwind v3 习惯写 `text-[--ai-primary]` / `bg-[var(--ai-primary)]`，样式不生效或传出开发提示。

**根因**：Tailwind v4 的任意值语法更简洁——`(var)` 括号自动转成 `var(--var)`；不再推荐 `[var(--x)]` 写法。

**修复**（本项目主题变量统一这套语法）：

```tsx
text-(--ai-primary)              // color: var(--ai-primary)
bg-(--ai-background)/80          // + 透明度修饰符（color-mix）
text-(--ai-primary-content)
border-(--ai-primary)/20
text-(--ai-foreground)/40
```

**配套布局类（移动端适配踩过的）**：

- `h-screen`（100vh 含地址栏）→ `h-dvh`（动态视口，规避移动端工具栏遮挡 composer）
- `w-[380px]` 硬编码 → `w-[min(380px,100vw)]`，窄屏自动收窄；`max-[480px]:w-full` 断点全屏吸底
- 安全区：`pb-[env(safe-area-inset-bottom)]`、`bottom-[calc(1.5rem+env(safe-area-inset-bottom))]`
  （注意：本仓库 rem → px 由 postcss-rem-to-pixel 转，但 Tailwind 的 `--spacing` 变量写法 `calc(var(--spacing)*3+env(...))` 是等价的 px 兜底，未被转换器误伤）

**防止复发**：改样式后确认产物 CSS 里类已生成，例如核对移动端断点与安全区规则：
```bash
grep -oE "100dvh|min\(380px, 100vw\)|safe-area-inset-bottom" dist/web-assistant-core.umd.css | sort -u
```