# 核心接口与分层

> 记录各层对外暴露的核心接口、约定与边界。接口签名以仓库实际代码为准，本文件是索引与导读。

## domain 领域层（纯业务规则，0 依赖）

不 import React / store / 请求 / DOM / 框架。类型 + 纯函数 + 校验，全部可单测。

| 模块 | 核心导出 | 职责 |
|------|----------|------|
| `action-tool-defs.ts` | `TOOL_DEFINITIONS` / `TOOL_DEFINITIONS_JSON` / `TOOL_USAGE_PROMPT` | AI 工具定义 + 系统提示词片段 |
| `inquiry.ts` | `validateInquiryEmail` / `validateInquiryDescription` / `INQUIRY_OVERRIDE_SPECS` / `findTargetField` / `extractServerError` / `InquiryPayload` | 询价校验、提交覆盖规格、服务端错误抽取 |
| `summary.ts` | `isSummaryRequest(userText, explicitType)` / `SUMMARY_PROMPT` / `PAGE_SUMMARY_KEYWORDS` | 页面总结请求判定 |
| `conversation-history.ts` | `parseConversationHistory(raw)` / `ConversationHistoryItem` | localStorage 历史解析 |
| `resume-credential.ts` | `parsePendingTurn(raw)` / `PendingTurn` | 断点续传凭据解析 |
| `user-profile.ts` | `parseUserProfile(raw)` / `UserProfile` | 用户资料解析 |
| `feedback.ts` | `Reaction = "up" \| "down" \| null` | 反馈类型 |

**约束**：时间/ID 作为参数注入，不内部 `new Date()`；不 import 任何模块。
**测试**：`src/domain/*.test.ts`，Vitest 纯 node 环境（无 jsdom），覆盖 53 用例。

## protocol 契约层（业务无关引擎）

禁止 import domain、禁止出现业务字段名、禁止发请求。只做"协议/引擎"。

| 模块 | 核心导出 | 职责 |
|------|----------|------|
| `dify-stream/workflow-events.ts` | `reduceWorkflowEvent(event, answer)` / `WorkflowEventOutcome` | 解析 Dify workflow 事件流 |
| `dify-stream/message-transform.ts` | `prepareModelMessages` / `stripToolCallsFromAssistant` / `extractToolResultMessages` / `truncateFromLastUser` | AI-SDK 消息预处理 |
| `dify-stream/stream-utils.ts` | 错误流 / Log/Dedup Transform | SSE 工具变换 |
| `dify-stream/workflow-resume.ts` | 依赖 `./workflow-events` 的续传逻辑 | 断点续传 |
| `dom-actions/` | `action-types` / `action-parser` / `action-resolver` / `actions/*` / `form-actions/*` | 页面操作解析 + 执行引擎 |
| `host-form.ts` | `findHostInquiryForm()` / `readHostInquiryForm()` / `HostInquiryFormMeta` | 读取宿主表单 name→value 快照 |

## components 视图层（纯展示）

- `assistant-ui/elements/` — AI 对话基础元素（reasoning / streaming-text / stopped-run…）
- `elements/` — surfaces / message-actions（`@/components/elements/surfaces` 为唯一权威）
- `ui/` — 原子组件（ai-assistant-icon 星芒图标、loader、button…）
- `thinking/` — 打字机思考动画

值进值出、样式、无障碍。禁止业务判断、请求、跨组件共享状态。

## features 应用层（组装编排）

| 模块 | 职责 |
|------|------|
| `chat-widget/` | 顶层容器：FAB / 对话框 / composer / 工具 UI / form-hint |
| `action-executor/` | 编排 protocol/dom-actions 执行页面操作（`action-tools.ts` 仅 `export * from "@/domain/action-tool-defs"`） |
| `page-context/` | 页面标题 / 内容提取（autofill） |

## services 基础层（Dify 基础设施）

- **`dify-chat-transport/`**（目录，Barrel Pattern）：`DifyChatTransport` 构造注入 `{ toolSchemas, buildInputs }` —— **DI 解耦**，services 不 import features，工具与入参由上层 `use-dify-sdk-assistant` 注入。
- **stores**：`user-profile-store` / `pending-turn-store` / `turn-store` / `node-progress-store` / `dify-message-store` / `new-message-store` / `stopped-state` / `dify-conversation`。数据初始化经 domain 的 `parse*` 解析器。
- **`inquiry-submit.ts`**：复刻宿主表单提交（读 host-form 全量字段 → INQUIRY_OVERRIDE_SPECS 覆盖 → `credentials: include` 原样 POST）。
- **`dify-config.ts` / `dify-api.ts`**：集中配置 + 请求封装。

## 主题系统（5 token）

| CSS 变量 | 语义 | 来源 |
|----------|------|------|
| `--ai-primary` | 品牌主色（按钮/浮标/高亮） | `ThemeConfig.primary` |
| `--ai-primary-content` | 主色上文字 | `ThemeConfig.onPrimary` |
| `--ai-background` | 面板表面色 | `ThemeConfig.background` |
| `--ai-foreground` | 前景文字 | `ThemeConfig.foreground` |
| `--ai-muted` | 次级文字/边框/悬停 | `ThemeConfig.muted` |

- 宿主经 `<script data-assistant-theme='{...}'>` 覆盖，fab-bootstrap 写入 `__web_assistant_config__.theme`
- 组件消费 `bg-(--ai-*)` / `text-(--ai-*)` Tailwind v4 任意值语法
- **语义色固定**：错误 `red-500`、成功 `green-600`，不随品牌主题变化

## 工具调用链路

1. features 构建 `toolSchemas` + `buildInputs` 注入 transport
2. `TOOL_DEFINITIONS_JSON` 通过 `inputs.tools` 传入 AI
3. AI 返回结构化工具指令块
4. protocol/dom-actions 解析执行（click / fill / navigate…）
5. confirm-tool-ui / frontend-tool-ui 展示执行态（失败 `red-500`）