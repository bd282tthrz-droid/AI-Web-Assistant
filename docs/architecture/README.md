# 架构总览（知识层）

> 本目录是项目的【知识层】：长期架构设计、技术选型与核心接口定义。
> 与短期的 `docs/specs/`（合同层）和排错经验 `docs/memories/`（记忆层）分离。

- [技术栈与选型](tech-stack.md)
- [核心接口与分层](core-interfaces.md)
- [构建与发布](build-publish.md)

---

## 一句话

**web-assistant** 是一个嵌入宿主网站的 AI 对话 Widget：宿主页插入一段轻量 FAB 脚本，点击后按需加载核心包（React + Assistant UI + Dify SSE），在 Shadow DOM 中渲染聊天界面；支持主题定制、表单自动填充、询价直达宿主系统。

## 分层拓扑（star 结构）

```
        ┌─────────────────────┐
        │     features 应用层   │  组装、编排（唯一同时认识 domain 与 protocol）
        └───────┬───────┬────┘
                │       │
┌───────────────▼──┐  ┌─▼───────────────┐
│ components 视图层 │  │ protocol  契约层│  业务无关引擎
│ (纯展示, 值进值出)│  │ (协议/DOM引擎) │  forbidden: 禁止 import domain
└───────────────┬──┘  └─┬───────────────┘
                │       │
        ┌───────▼───────▼────┐
        │      domain 领域层   │  纯 TS 业务规则, 零依赖
        └────────────────────┘
```

**两条铁律**：

1. **依赖单向**：`features → components → protocol → domain`，箭头永远向右。
2. **star 拓扑**：`domain` 与 `protocol` 是互不知晓的叶子（domain 零依赖；protocol 不 import 业务）。只有 `features` 同时认识两边，负责组装、编排、错误定位、api 适配。

## 目录地图（真实文件）

```
src/
├── domain/                    # 纯业务规则（0 import）
│   ├── action-tool-defs.ts    #   工具定义 + System Prompt 片段
│   ├── inquiry.ts             #   询价校验 / 覆盖规格 / 服务端错误抽取
│   ├── summary.ts             #   页面总结请求判定
│   ├── conversation-history.ts#   历史会话解析
│   ├── resume-credential.ts   #   断点续传凭据解析
│   ├── user-profile.ts        #   用户资料解析
│   ├── feedback.ts            #   反馈 Reaction 类型
│   └── *.test.ts              #   每个纯函数必须有落地单测
├── protocol/                  # 业务无关引擎
│   ├── dify-stream/           #   Dify SSE 协议（workflow-events / message-transform / stream-utils / workflow-resume）
│   ├── dom-actions/           #   页面操作引擎（action-types / parser / resolver / actions/ / form-actions/）
│   └── host-form.ts           #   宿主表单读取（name→value 快照）
├── components/                # 纯展示组件（assistant-ui 元素、ui 原子、thinking…）
├── features/                  # 应用层
│   ├── chat-widget/           #   聊天 Widget（FAB / 对话框 / composer / 工具 UI）
│   ├── action-executor/       #   页面操作执行编排
│   └── page-context/          #   页面上下文提取
├── services/dify/             # Dify 基础设施（transport / stores / inquiry-submit / api）
├── hooks/                     # 业务逻辑 Hook
├── constants/                 # 集中常量（api.ts, icon.ts, theme.ts）
├── utils/                     # 纯工具（cn / debug-log / dev-test-helper）
├── schemas/                   # Zod Schema
├── providers/                 # 全局 Provider（QueryProvider 等）
└── embed/                     # 嵌入层
    ├── fab-bootstrap.ts       #   轻量 FAB 入口（无 React）
    ├── core-bootstrap.ts      #   核心包入口
    └── fab-assets.ts          #   FAB 样式 / 星芒图标
```

## 验收标准（改动后自查）

- **domain 纯度**：删除 `components/` + `features/` 后，`domain/` 仍能编译且单测全绿 → 探针命令：`grep -rn "@/features\|@/hooks\|@/components" src/domain src/protocol | wc -l` 应为 0
- **protocol 隔离**：`src/protocol` 不得出现 业务字段名 / domain import / 请求
- **门禁**：`npx tsc -b` → `pnpm test`（Vitest 53 用例）→ `pnpm build:dist`（fab + core 两段构建）全绿
- 样式消费 CSS 变量 `--ai-*`，不硬编码品牌色；错误=`red-500`、成功=`green-600` 固定语义色