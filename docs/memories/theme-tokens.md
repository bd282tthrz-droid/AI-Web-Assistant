# 踩坑：主题 token 语义与"错误必须固定红"

**背景**：项目把硬编码色值收敛为 5 个可配置 CSS 变量（`--ai-*`），宿主可经 `data-assistant-theme` 换肤。但换肤过程中踩了一个语义坑。

**症状**：主题色改掉后，**错误提示/错误状态也跟着主题色漂移**，甚至从红色变成品牌主色——用户明确要求"错误提示依然是红色，这个不改变"。

**根因**：错误提示属于**语义色**，被误当成了品牌色来映射 —— 为了"全面换肤"把 `text-red-500` 一起替换成 `text-(--ai-primary)`，导致错误提示跟随主题。

**结论（本项目固化）**：

- **品牌主题色**（可配置，消费 `--ai-*`）：按钮、浮标、高亮、面板、文字、次级
- **语义色**（固定，不随主题）：**错误 = `red-500`**（错误提示边框/底/文字）、**成功 = `green-600`**（✓ Submitted）
- 换主题只改品牌色；危险信号永远可辨识

**修复范围**（6 处错误展示转回固定红）：
- `assistant-message/error-panel.tsx` → `border-red-500/30 bg-red-500/10 text-red-500`
- `chat-dialog/inquiry-form-card.tsx`（FieldError ×2 + 提交失败）
- `chat-dialog/info-card.tsx`（FieldError）
- `tool-ui/confirm-tool-ui/index.tsx`（46、48 行）
- `tool-ui/frontend-tool-ui.tsx`（51、53 行）

**保留品牌色**（非错误）：tool 执行中 loading、wandMagic、ghost 按钮 hover、form-hint 浮标。

**防止复发**：改动主题相关样式时，给"错误/成功"类 grep 一遍确认没被一起替换：`grep -n "text-red-500\|text-green-600\|--ai-primary" <变更文件>`。