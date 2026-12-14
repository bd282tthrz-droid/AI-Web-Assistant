---
name: api-change
description: 接口、DTO 与 Zod Schema 变更校验流。涉及 API Endpoint / Zod Schema / 请求封装 / 工具定义或 Dify 协议变更时运行。
---

# api-change · 接口与 Zod/DTO 变更校验流

验证任何**接口 / DTO / 数据契约**变更不破坏分层边界与既有消费方。

## 触发场景

- 新增/修改 `API_ENDPOINTS`、`DIFY_CONFIG`、`APP_ENV`
- 改动 `src/schemas/` 的 Zod Schema 或外部数据解析
- 改动领域类型 `src/domain/*.ts`（types + parse 函数）
- 改动 Dify 协议解析 `src/protocol/dify-stream/`
- 改动工具定义 `TOOL_DEFINITIONS` / `TOOL_USAGE_PROMPT`

## 检查清单

### 集中化
- [ ] Endpoint 集中在 `src/constants/api.ts`，无业务代码硬编码路径
- [ ] 环境变量经集中配置（`dify-config.ts` / `api.ts`），无 `import.meta.env` 直读

### 分层归属
- [ ] **DTO 校验放 `/schemas`（Zod）或 `/domain`（纯 TS 类型），组件内无 schema**
- [ ] **domain**：类型/校验/纯解析函数，零依赖，时间/ID 参数注入
- [ ] **protocol**：Dify 协议 / DOM 引擎，不 import domain、不出现业务字段名
- [ ] **services**：请求封装 + DI（`DifyChatTransport` 注入 toolSchemas/buildInputs），不 import features

### 请求管理
- [ ] 服务端请求走 TanStack Query（`useQuery`/`useMutation`），禁止裸 fetch
- [ ] 请求路径来自 `API_ENDPOINTS`

### 兼容性
- [ ] 字段变更已同步消费方：`grep -n "字段名" src --include=*.ts --include=*.tsx` 全绿
- [ ] 外部数据解析容错（`parse*` 处理 null / 非法输入，返回安全默认）
- [ ] 移除的字段无残留 import（`npx tsc -b` 兜底）

### 测试
- [ ] 纯解析函数有真实 Vitest 单测（`src/domain/*.test.ts`、`src/protocol/*.test.ts`）
- [ ] `pnpm test` 全绿（当前 8 files / 53 tests）

## 运行命令

```bash
# 校验分层边界
grep -rn "@/features\|@/hooks\|@/components" src/domain src/protocol | wc -l   # 期望 0

# 查字段消费方
grep -rn "<字段名>" src --include=*.ts --include=*.tsx

npx tsc -b && pnpm test
```

## 验收

- 边界探针 = 0，字段消费方全部同步，测试全绿
- DTO 变更对"宿主表单提交"这类外部依赖特殊注意：`host-form.ts` 全量字段快照 + `INQUIRY_OVERRIDE_SPECS` 只覆盖必要字段，其余原样透传