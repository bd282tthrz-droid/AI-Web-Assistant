# 踩坑：erasableSyntaxOnly 禁止构造器参数属性

**症状**：写 DI 注入类时按习惯用构造器参数属性简写：

```ts
class DifyChatTransport {
  constructor(private readonly deps: Deps) {}   // ❌
}
```

**`npx tsc -b` 报错**：`Parameter property constructor(private) is only allowed when 'erasableSyntaxOnly' is false`。

**根因**：项目 `tsconfig` 开启 `erasableSyntaxOnly`（TypeScript 6+），要求类型相关语法全部可被"擦除"，构造器参数属性属于运行时语义，被禁。

**修复**：改用显式类字段 + 构造器赋值：

```ts
class DifyChatTransport {
  private readonly deps: Deps;   // ✅ 显式字段
  constructor(deps: Deps) {
    this.deps = deps;
  }
}
```

**验证**：改动后 `npx tsc -b` 通过。

**类似项目约定**：DI 解耦——`services/dify/dify-chat-transport` 不 import features，`toolSchemas` / `buildInputs` 由上层 hook 注入。