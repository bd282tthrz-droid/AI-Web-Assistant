---
name: build-verify
description: 本地编译、类型检查、单测与产物构建验证流。任何交付前运行，作为质量门禁。
---

# build-verify · 编译/类型/测试/构建验证流

每次代码改动交付前的**最终门禁**。三连通过了才允许提交。

## 步骤

```bash
# 1. 类型检查
npx tsc -b

# 2. 单元测试（领域纯函数）
pnpm test            # vitest run → 期望 8 files / 53 tests passed

# 3. 构建产物（fab + core 两段）
pnpm build:dist      # 产出 dist/web-assistant-fab.umd.js + web-assistant-core.umd.{js,css}
```

## 检查项

### tsc
- [ ] 无 `any` 相关报错、无构造器参数属性（`erasableSyntaxOnly`）
- [ ] 无残留 import（删字段/文件后）

### test
- [ ] `Test Files 8 passed / Tests 53 passed`
- [ ] 新增纯函数必须带真实测试（glob：`src/**/*.test.ts`，Vitest node 环境）

### build:dist
- [ ] fab 入口 ≈3.9KB，core 入口构建成功
- [ ] CSS 重命名生效：`dist/web-assistant-core.umd.css` 存在
- [ ] 如需核对产物类已生成：
  ```bash
  grep -c "需要核对的类或变量" dist/web-assistant-core.umd.css
  ```
- [ ] 版本同步：`package.json version` === `fab-bootstrap.ts CORE_VERSION`

## 失败处理

- 任一环节失败 → 停下，读错误，按"先方案后执行"给修复方案，**不静默绕过**
- tsc 通过但 test 失败 → 定位是断言还是实现问题
- 构建失败 → 常因 Tailwind 类未识别、postcss-rem-to-pixel 转换、external 配置

## 通过标准

三连全绿 + 产物类核对通过 + 版本同步，方可提交。