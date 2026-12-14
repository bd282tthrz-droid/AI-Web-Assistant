# 踩坑：HeroUI v3 与 v2 API 不兼容

**症状**：按 v2 经验写 `color="primary"`、`isLoading`、`variant="solid"` 等，类型错误或样式不生效。

**根因**：HeroUI v3（基于 Tailwind v4）API 大改，禁止凭 v2 记忆。

**修复**：

- `color="primary"` → 删除 color prop，改用 `variant="primary"`
- `isLoading` → `isPending`
- v2 `variant`：`solid/bordered/light/flat/faded/shadow/ghost`
- v3 `variant`：`primary/secondary/tertiary/outline/ghost/danger/danger-soft`
- v3 的 `variant="primary"` ≈ v2 的 `color="primary" + variant="solid"`
- 保留：`size` (`sm/md/lg`)、`fullWidth`、`isDisabled`、`isIconOnly`、`onPress`
- **不需要 HeroUIProvider**，直接使用组件

**验证字段正确性**（必查，禁止记 API）：
- 官方文档：https://heroui.com/en/docs/react/components/
- 类型定义：`node_modules/@heroui/styles/dist/components/<component>/<component>.styles.d.ts`

**防止复发**：写任何 HeroUI 组件前先查类型定义；改动后跑 `npx tsc -b`。