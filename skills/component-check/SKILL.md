---
name: component-check
description: 检查 React 组件是否遵守项目 UI/组件规范（箭头函数 / 150 行 / 未泄业务逻辑 / 主题 token / 语义色）。改动 UI 组件后运行。
---

# component-check · UI/组件规范检查流

检查**被改动或新增的 React 组件**是否符合本项目 UI 规范。用于提交前自查与 Code Review。

## 检查清单

遍历改动涉及的 `.tsx` 文件，逐条核对：

### 结构与命名
- [ ] **箭头函数**：`const Component = () => {}`，不写 `function Component()`
- [ ] **命名**：kebab-case 文件名；Hook 文件 `use-` 开头；组件帕斯卡命名
- [ ] **行数**：单文件 ≤ 150 行；超限 → 建议 Barrel Pattern（同名目录 + `index.ts`）
- [ ] `displayName` 设置（组件工厂时）

### 类型与导入
- [ ] 无 `any`（不确定用 `unknown`）
- [ ] 图标来自 `@/constants/icon.ts`（或 `ai-assistant-icon`）
- [ ] API 路径来自 `@/constants/api.ts`，不硬编码 URL
- [ ] 环境变量走集中配置，无 `import.meta.env.VITE_*` 直读

### 业务与职责
- [ ] 组件内**无业务判断业务规则**（理论上层 `if (业务)`；应放 domain/编排层）
- [ ] 无裸 `fetch`/`ky` 手动管状态（走 TanStack Query）
- [ ] 分支 ≥ 3 时用 `Record<type, handler>` 映射表，无 if-else 链

### 样式合规
- [ ] 品牌色消费 `--ai-*` 变量（`text-(--ai-primary)`），不硬编码品牌 hex
- [ ] **语义色固定**：错误 `text-red-500`、成功 `text-green-600`，不随主题
- [ ] 用户可见文本全英文（标签/按钮/提示/错误）
- [ ] 移动端：对话框响应式（`w-[min(380px,100vw)]` + `max-[480px]`）、`h-dvh`、安全区处理（如底部输入区）

## 运行命令

```bash
# 行数超限检查
for f in <changed files>; do [ "$(wc -l < "$f")" -gt 150 ] && echo "OVER 150: $f"; done

# 违规依赖方向探针（domain/protocol 不得 import 上层）
grep -rn "@/features\|@/hooks\|@/components" src/domain src/protocol | wc -l   # 期望 0

# 语义色确认（改动文件里）
grep -n "text-red-500\|text-green-600" <changed files>
```

## 通过标准

- 上述清单全勾（或明确说明豁免理由）
- `npx tsc -b` 通过
- 视觉核对：主题换色后错误提示仍为红色