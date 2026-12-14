# 前端编码规则 · React + TypeScript

> **来源**：由《前端开发规范 v4.0》+ 4 份学习笔记整合而成的精简指令版。
> **用法**：每次生成代码前先读本节；产出后必须过一遍 §4 禁用清单自查。
> **等级**：**MUST**=必须（P0，违反视为不合格）；**SHOULD**=应当；格式类一律交给 ESLint/Prettier，AI 不纠结格式。

---

## 0. 五条总原则（全部 MUST）

1. **边界防御，内部信任**：外部数据（接口响应、URL 参数、storage、`postMessage`、`JSON.parse` 结果、SDK 回调）一律当作 `unknown`，先 Zod 校验 + 归一化再进业务层；进入后按类型契约写，**禁止满屏 `?.` 掩盖契约问题**。
2. **失败必须有出口**：解构、`JSON.parse`、数组方法、`Object.keys`、每个 `await` 都要有兜底值或 `catch`；`loading` 复位写进 `finally`。
3. **界面永不白屏**：单点异常只降级为局部报错/空态；页面级 ErrorBoundary 必需；数据驱动视图必须显式渲染 loading / empty / error 三态。
4. **正确性 > 可读性 > 性能**：性能改动必须有测量依据，禁止凭直觉"优化"；不写无意义的深拷贝、缓存、memo。
5. **不可变**：禁止修改 props、入参、共享对象/数组；state 更新一律不可变写法（`map` / `filter` / 展开 / setState 函数式）。

## 1. 秒查表（写每一行前对照）

| 场景 | ✅ 正确写法 | ❌ 错误写法 | 规则 |
|------|-----------|-----------|------|
| 值可能 null/undefined 再解构 | `const { a } = data ?? {}` | `const { a } = data` | D-01 |
| 0 / '' / false 是合法值 | `a ?? b` | `a \|\| b` | D-03 |
| 调数组方法前 | `Array.isArray(data) ? data.map(...) : []` | `(data \|\| []).map(...)` | C-01 |
| 元素可能不是对象 | 逐项归一化 `toUser(item)` | `item?.name` 一路透传 | C-03 |
| `Object.keys` 前 | `isPlainObject(data) ? Object.keys(data) : []` | `Object.keys(data \|\| {})` | C-04 |
| 同一 key 3+ 分支 | 映射表 `as const satisfies` + `keyof typeof` | if/switch 链 | F-05~F-07 |
| 前置条件不满足 | 守卫语句提前 `return` / `throw` | 大 `if` 包住主流程 | F-08 |
| 每个 await | `try/catch/finally`（禁止空 catch / 只 console） | 裸 await | A-01~A-03 |
| 并发请求 | `Promise.all` / `allSettled` + `map` 返回值收集 | `forEach` 里 await / 回调里 push 共享数组 | A-04/A-05/A-07 |
| 改集合某元素 | `data.map(i => ({ ...i, k: v }))` | `x.age = 12` | M-01/M-02 |
| 删除元素 | `setList(prev => prev.filter(...))` | `forEach + splice` | C-07/C-09 |
| 业务字面量 | `UPPER_SNAKE_CASE` 常量带单位（`_MS`/`_PX`） | `if (code === 120)` | T-07/T-08 |
| 参数 ≥3 且语义相关 | 对象参数 + `interface` | 长位置参数 | O-06 |
| 列表为空 | 渲染空态组件 | `return null` | R-01 |
| 组件定义位置 | 模块顶层 | render 内定义（每次都是新类型，子树重建） | R-07 |
| 异步时序 | 竞态防护（请求序号 / AbortController） | 旧响应覆盖新结果 | A-09 |

## 2. MUST 规则（按主题）

### B 数据边界
- B-01/B-02 接口/URL/storage/postMessage/JSON.parse/SDK 回调的数据必须校验 + 归一化（`null` 数组→`[]`）。
- B-03 校验用 **Zod**：Schema 放 `src/schemas/*.schema.ts`，请求/响应校验放 `src/services/`，类型由 `z.infer` 推导。
- B-05 校验失败必须「上报 + 降级」，禁止静默返回假数据。
- B-06 禁止 `any` 承接外部数据，用 `unknown` 后收窄。
- B-07 金额用整数最小单位（分）或 decimal，禁止浮点累加。
- B-08 密钥/Token/真实用户数据禁止硬编码、禁止明文写日志（日志脱敏）。

### D 解构与默认值
- D-01 对可能 null/undefined 的值解构前必须兜底 `?? {}`。
- D-02 禁止用解构默认值 `{ data = {} }` 兜 `null`（只对 undefined 生效）。
- D-03 `0`/`''`/`false` 合法时只能用 `??`，禁止 `||`。
- D-05 Props 每个字段显式声明可选性 + 消费处确定默认语义。

### C 集合与属性访问
- C-01 数组方法前 `Array.isArray`；C-02 禁止 `instanceof Array`。
- C-03 遍历元素逐项归一化（`item ?? {}` 或 normalizer），不只靠 `?.`。
- C-04 `Object.keys/values/entries` 前必须 `isPlainObject`。
- C-05 连续 2 个以上 `?.` 视为契约不清，需归一化或重构。
- C-06 列表 `key` 用业务唯一 ID，禁止 index / `random()`。
- C-07 删除单个：`findIndex + splice`（非 React 场景）；C-08 可能匹配多个：`filter`。
- C-09 React state 数组只允许不可变更新，禁止 `splice`/`sort` 原地操作。
- C-10 判断存在用 `some`、取第一个用 `find`；C-11 `map` 用于生成新数组，纯副作用用 `forEach`/`for...of`。

### F 分支与守卫语句
- F-02 禁止嵌套三元；F-03 分支内有副作用（请求/多处 setState/弹窗）禁止改三元。
- F-05 同一变量 3+ 分支 → 映射表（对象/Map）或策略模式；F-06 用 `as const` + `satisfies`，类型 `keyof typeof` 反推；F-07 映射表放组件外，缺 key 必须有显式兜底。
- F-08 守卫语句优先，函数嵌套 ≤2 层；F-09 提前 return 前确认 `finally`/资源释放仍执行；F-10 守卫语句中禁止副作用。

### A 异步与错误处理
- A-01 每个 `await` 有失败出口（try/catch 或 `to()`）；A-02 `loading` 复位必须在 `finally`。
- A-03 捕获错误禁止静默吞掉：至少「上报 + 面向用户降级文案」。
- A-04 禁止 `forEach` + 异步；用 `Promise.all`/`allSettled`/`for...of`。
- A-06 `JSON.parse` 必须 try/catch + 再形状校验。
- A-07 并发结果通过 `map` 返回值收集，禁止回调中 push 外部数组。
- A-08 卸载后 setState 场景做存活性判断或可取消方案；A-09 竞态用 AbortController / 请求序号，禁止旧响应覆盖新结果。

### M 不可变与副作用
- M-01 禁止修改 props / 传入对象数组及其内部元素。
- M-02 状态更新用不可变写法 + setState 函数式更新。
- M-04 副作用（请求/订阅/DOM）只能出现在 hooks 或事件回调，禁止写进渲染体。
- M-06 渲染期禁止副作用：不写 `ref.current`、不改 props/state、不用 `Date.now()`/`Math.random()` 生成渲染结果。

### T 类型与常量
- T-01/T-02 同一实体只保留一个主类型，视图用 `Pick`/`Omit`/`Partial` 派生；禁止复制粘贴多份 interface。
- T-03 派生层数 ≤2，禁止 `Pick<Omit<Partial<T>>>` 套娃。
- T-05 外部数据主类型必须来自 `z.infer`。
- T-07 有业务含义的字面量必须命名；T-08 `UPPER_SNAKE_CASE` + 单位后缀 + 注释来源。
- T-09 相关常量用 `as const` 对象分组，优先于 enum；T-11 语义不同的常量禁止合并。

### O 参数与对象
- O-02 提交接口的参数必须显式可读；用 `...form` 时 form 必须就是接口模型。
- O-03 禁止透传 `touched`/`errors`/`dirty` 等表单 UI 状态给接口。
- O-06 参数 ≥3 且语义相关 → 对象参数 + interface。

### R 渲染兜底
- R-01 列表空态必渲染，禁止 return null；R-02 页面/路由级 ErrorBoundary。
- R-04 兜底 UI 不展示堆栈/内部字段名/接口地址；R-05 所有 UI 文案用英文。
- R-06 数据驱动视图显式渲染 loading/empty/error 三态。
- R-08 禁止未清洗的 `dangerouslySetInnerHTML` 与 HTML 字符串拼接（XSS）。

### RU 复用与依赖
- RU-01 通用交互（点击外部关闭/防抖/节流/媒体查询/存储同步）用成熟 hook 库，禁止手写。
- RU-02 订阅/定时器/socket/监听必须成对清理（useEffect 返回 cleanup）。
- RU-06 靠字符串字面量共享状态的隐式耦合收口为模块（如 `tokenStore`）。

### 命名与函数（NAME / FN）
- NAME-01 命名表达意图，禁止 `data1`/`tmp`/`l`/`handleClick`；NAME-02 同一概念全项目统一词汇。
- NAME-06 类/对象内部去重复前缀（`car.carColor`→`car.color`）；导出函数保留语义（`getUser` 不缩写为 `get`）。
- NAME-08 布尔用 `is`/`has`/`can`/`should`，禁止否定式命名。
- NAME-07 组件/类 PascalCase，变量/函数 camelCase，常量 UPPER_SNAKE_CASE，文件 kebab-case。
- FN-01 一个函数只做一件事；FN-02 只保留一层抽象。
- FN-04 禁止 flag 参数（boolean 切换行为），拆成两个函数。
- FN-05 副作用收口一处，能纯函数就纯函数；FN-06 禁止污染全局/内置原型。
- FN-07 禁止修改入参，默认值用展开合并返回新对象；FN-08 复杂条件封装谓词 `isXxx`。
- FN-13 用映射/策略替代按类型分支，不必建类继承；DS/CLS/SOLID 遵循组合优于继承、接口隔离、依赖倒置，但**禁止"抽象表演"**（一堆纯转发方法）。

### 注释（COM）
- COM-01 注释写"为什么"与业务规则，不复述代码；COM-02 不留注释掉的代码；COM-03 不写日志式注释；COM-04 不用位置标记（`/////`）。

## 3. 安全红线（P0）

- 禁止未清洗 `dangerouslySetInnerHTML` / HTML 拼接（XSS）。
- 禁止密钥/Token/用户数据硬编码、`localStorage` 明文存 token（生产优先 HttpOnly Cookie）。
- 禁止把敏感信息/未公开业务逻辑写入日志或上传第三方 AI 服务。
- 禁止金额浮点累加（用分/decimal）。

## 4. 禁用清单（每次产出后逐条自查，命中即修改）

1. 直接解构可能为 `null` 的值；2. `(data || []).map(...)`；3. 空 `catch` 或只 `console`；
4. `forEach` + `await` / `splice`；5. 修改 props/入参/共享数组；6. 裸魔法数字；
7. `any` 承接外部数据；8. 组件定义在 render 内；9. `loading` 不复位 / 不在 `finally`；
10. 无竞态防护的异步 setState；11. 重复 interface；12. 注释掉的代码 / 日志式注释；
13. `?.` 链超过 2 层；14. 渲染期副作用；15. 守卫 handled 却被静默吞掉的上报。

## 5. 交给工具，不占用 AI 与人工

- 缩进/引号/换行/排序、未用变量、`console.log`、嵌套深度、魔法值 → **Prettier / ESLint**（AI 不纠结格式）。
- 每处 `eslint-disable` / `@ts-ignore` / `as any` 必须写注释理由。
- 提交前必须跑 `npm run verify`（lint + tsc + build），只跑 lint 不够。

---

## 附录：本项目工具映射

原规则面向通用前端工程，本项目工具链已对应：

| 原规则 | 本项目 |
|--------|--------|
| `npm run verify`（lint + tsc + build） | `pnpm lint`（oxlint）+ `npx tsc -b` + `pnpm build:dist` |
| ESLint | oxlint（`.oxlintrc.json`） |
| 单测 | Vitest（`pnpm test`，`src/**/*.test.ts`，纯 node 环境） |
| `src/schemas/*.schema.ts` | `src/schemas/` + 分层校验（Zod）；纯 TS 类型放 `src/domain/` |

> 与仓库其他规则的关系：本文件管"**代码怎么写正确**"（边界/异步/不可变/XSS）；`CLAUDE.md` 管"项目怎么组织"（分层/集中/命名/HeroUI v3）；`AI-Agent编码规范.md` 管"业务逻辑分层"。三者并存、互为补充。