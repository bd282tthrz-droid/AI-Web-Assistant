# 技术栈与选型

> 本文件记录 web-assistant 的技术选型与选择理由，供后续演进决策参考。

## 技术栈总表

| 技术             | 版本     | 用途                                           |
| ---------------- | -------- | ---------------------------------------------- |
| React            | 19+      | UI 框架                                        |
| TypeScript       | 6+       | 类型安全（`erasableSyntaxOnly` 开启）           |
| HeroUI           | v3.2.4   | UI 组件库（基于 Tailwind v4，不需要 Provider） |
| assistant-ui     | latest   | AI 对话组件（Thread / Composer）               |
| react-icons      | fa6 模块 | 图标库（集中管理于 src/constants/icon.ts）     |
| Zod              | v4       | 外部数据校验（API / 表单）                     |
| Dify             | 云端     | AI 后端（SSE 流式响应）                        |
| Vercel AI SDK    | v7       | AI 运行时                                      |
| dify-ai-provider | v1       | Dify ↔ AI SDK 适配层                           |
| TanStack Query   | latest   | 服务端状态管理（统一缓存/去重/重试）           |
| Vite             | v8       | 构建工具                                       |
| Tailwind CSS     | v4       | 样式框架                                       |
| Vitest           | v5       | 领域层单测（纯 node，无需 jsdom）              |
| oxlint           | -        | 静态检查                                      |

## 关键选型理由

### 1. UMD 嵌入而非 npm 同构

产物以 UMD bundle 发行于 npm，宿主网站用 `<script>` 直接引用（jsdelivr CDN），**无需安装任何依赖**。外部化列表为 `[]`，React 等全部打进 bundle。代价是体积大（核心包约 3.85MB / gzip 1.08MB），通过**按需加载**缓解：先渲染 3.9KB 的 fab 入口，点击后才加载核心包。

### 2. 三段式构建

`pnpm build:dist` 依次产出：

| 模式 | 入口 | 产物 | 特点 |
|------|------|------|------|
| fab  | `src/embed/fab-bootstrap.ts` | `web-assistant-fab.umd.js` | 纯 DOM，无 React，轻量 |
| core | `src/embed/core-bootstrap.ts` | `web-assistant-core.umd.js` + `.css` | 按需加载，React 全家桶 |

产物带 `?v=` 版本参数强破缓存，`CORE_VERSION` 必须与 `package.json` 同步。

### 3. HeroUI v3（免 Provider + API 变化）

- v3 基于 Tailwind v4，**不需要 HeroUIProvider 包裹**
- `index.css` 必须先 `@import "tailwindcss"` 再 `@import "@heroui/styles"`
- API 与 v2 不兼容（详见记忆层 `heroui-v3-api.md`）

### 4. Shadow DOM 隔离

界面渲染在 `#web-assistant-shadow-host` 的 Shadow Root 内，宿主页面样式无法泄漏进来；主题通过 `:host` 注入 CSS 变量 `--ai-*` 级联到内部所有元素。

### 5. AI 后端双通道

- **Dify**：`v1/chat-messages` SSE 流式，云端
- **本地 Agent**：`/local/api/ai/chat/demo`（ai-sdk Data Stream，支持 tool 回传）
- 经 `dify-ai-provider` 适配到 Vercel AI SDK runtime

### 6. 分层驱动（详见 core-interfaces.md）

业务规则下沉 `domain/`（纯函数可单测）、协议引擎下沉 `protocol/`、应用层 `features/` 只编排。**理由：压缩改动半径** —— 一次改动尽量只动一个文件、影响一个组件。

## 环境变量（集中管理）

`.env.local`：

```
VITE_DIFY_API_KEY=app-xxx
VITE_DIFY_APP_ID=your-app-id
VITE_DIFY_DEV=true
```

业务代码**禁止**直接 `import.meta.env.VITE_*`，统一走 `src/constants/api.ts`（`DIFY_CONFIG` / `APP_ENV`）或 `src/services/dify/dify-config.ts`。