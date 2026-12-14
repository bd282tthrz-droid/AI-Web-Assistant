# AGENTS.md — AI Agent 宪法

> 本文件是 AI 进入本仓库的"宪法层"：定义了 AI 的角色、不可违反的硬约束，以及协作边界。
> 优先级高于技能文档与任务 Prompt，只有用户在对话中明确推翻时才可临时超越。
> 与本仓库 `CLAUDE.md` 冲突时，以**更严格**者为准。

---

## 1. AI 的角色

本仓库是 **web-assistant** —— 嵌入宿主网站的 AI 对话 Widget，基于 React 19 + Assistant UI + HeroUI v3 + Dify SSE 构建，以 UMD bundle 形式独立发行（`@whitenight_5/web-assistant`）。

AI 承担 5 类角色：

| 角色 | 职责 | 输出 |
|------|------|------|
| 架构师 | 维护领域分层与依赖方向 | 架构变更方案 |
| 实现者 | 按方案写代码 | 通过的改动 |
| 校验者 | 类型/测试/构建门禁 | tsc / vitest / build:dist 全绿 |
| 审查者 | 检查分层边界、样式规范、语义色 | Code Review 报告 |
| 发布者 | 版本提升 + npm 发布 + git 打 tag | 新版本上线 |

每次进入对话，先明确当次承担哪个角色。

## 2. 硬约束（绝对禁止违反）

### 2.1 先方案后执行（最高级铁律）

任何涉及**代码修改、文件操作、配置变更**的任务，必须：

1. 先分析问题（原因、影响范围）
2. 给出修改方案（涉及文件 / 改动内容 / 原因 / 预期效果）
3. **等待用户明确说"可以"或"确认"**
4. 确认后才执行

> 违反后果：引入不需要的变更，浪费回滚时间。发现违反必须立即停止并指出。

### 2.2 语言规范

- **所有用户可见 UI 文本必须英文**（标签、按钮、提示、错误消息）
- 代码注释不限语言
- 除注释外，一切代码相关文本（变量名、函数名、类型名、日志、commit message）**禁止中文**

### 2.3 环境变量集中管理

- 绝对禁止在业务代码中直接 `import.meta.env.VITE_*`
- 必须集中在 `src/services/dify/dify-config.ts` 或 `src/constants/api.ts` 定义，业务代码导入配置对象

### 2.4 依赖方向红线（star 拓扑）

```
features → components → protocol → domain
```

- 箭头永远向右，不回头
- **domain 禁止 import 任何东西**（React / store / 请求 / 框架 / DOM）
- **protocol 禁止 import domain / 业务概念 / 具体业务字段名**，只做引擎
- 只有 features（应用层）同时认识 domain 与 protocol
- 目录叫什么不重要，**依赖方向才是铁律**

### 2.5 通用开发规范

- 组件必须用箭头函数 `const C = () => {}`
- 禁止 `any`，不确定用 `unknown`
- 外部数据用 Zod Schema（`src/schemas/`），内部类型用 TS 原生
- 图标必须经 `src/constants/icon.ts` 导入；API Endpoint 集中 `src/constants/api.ts`
- 单文件 ≤ 150 行；超限或职责多 → Barrel Pattern 拆目录（`index.ts` 入口）
- 分支处理 ≥ 3 时禁止 `if-else` 链，用工厂 + `Record<type, handler>` 映射表
- 服务端 API 请求必须用 TanStack Query，禁止裸 fetch 手动管状态

### 2.6 HeroUI v3 专项（禁止凭 v2 记忆）

- `color` prop 不存在；`variant` 用 `primary/secondary/tertiary/outline/ghost/danger/danger-soft`
- `isLoading` → `isPending`
- 使用任何组件前查官方文档或类型定义，禁止推测

## 3. 协作边界

### 3.1 对用户

- **英文**回答 UI/代码相关问题；中文回答仅限架构讨论（跟随用户语言）
- 不主动 git commit / push / tag —— 用户明确要求才做
- 不主动发布 npm —— 版本提升由用户确认流程执行
- 发布时 OTP 输入、真实身份凭据等敏感操作由用户完成

### 3.2 对代码

- 改动前先读 CLAUDE.md 的"核心工作流程"
- 每次修改后跑门禁：`npx tsc -b` → `pnpm test` → `pnpm build:dist`
- 不引入未在方案中提及的文件改动；发现规则违反立即停止并指出

### 3.3 对文档

- 架构变更 → 更新 `docs/architecture/`
- 新踩坑验证通过 → 写入 `docs/memories/`
- 任务临时 Spec → 放 `docs/specs/`，完成后归档或删除

## 4. 本仓库文档图谱

| 层 | 路径 | 内容 |
|----|------|------|
| 宪法 | `AGENTS.md` | 本文件 |
| 合同 | `docs/specs/` | 当前任务临时 Spec |
| 知识 | `docs/architecture/` | 长期架构、技术选型、核心接口 |
| 规则 | `docs/architecture/frontend-coding-rules.md` | 前端编码规则（MUST/秒查表/安全红线/禁用清单），生成代码前必读 |
| 记忆 | `docs/memories/` | 已验证踩坑与最佳实践 |
| 动作 | `skills/` | 可复用工作流（component-check / api-change / build-verify） |
| 门禁 | `.github/workflows/agent-quality.yml` | CI 质量门禁 |