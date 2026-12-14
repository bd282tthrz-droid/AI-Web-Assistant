# 构建与发布

> 记录构建模式、产物、发布流程与版本管理约定。

## 构建模式（Vite）

`vite.config.ts` 按 `mode` 分派，`pnpm build:dist` = fab + core 两段，`prepublishOnly` 自动执行：

| 命令 | 模式 | 入口 | 产物 |
|------|------|------|------|
| `pnpm dev` | default | — | dev server + `/local` 代理 |
| `pnpm build` | default | — | `tsc -b && vite build`（demo 站点） |
| `pnpm build:lib` | library | `src/embed/index.ts` | `web-assistant.umd.js` + `.umd.css` |
| `pnpm build:fab` | fab | `src/embed/fab-bootstrap.ts` | `web-assistant-fab.umd.js`（无 React，≈3.9KB） |
| `pnpm build:core` | core | `src/embed/core-bootstrap.ts` | `web-assistant-core.umd.js` + `.umd.css` |
| `pnpm build:dist` | fab+core | — | 发布用完整产物 |

**CSS 重命名插件**：closeBundle 阶段将 `dist/web-assistant.css` 改名为 `{fab|core}.umd.css`，与 JS 同名。

## 产物清单（dist/）

| 文件 | 约 | 说明 |
|------|------|------|
| `web-assistant.umd.js` | 1.2MB | 单 bundle 完整入口（library 模式） |
| `web-assistant-fab.umd.js` | 3.9KB | 轻量 FAB 入口（无 React，DOM API） |
| `web-assistant-core.umd.js` | 3.85MB | 核心包（fab 点击后按需加载） |
| `web-assistant-core.umd.css` | 488KB | 核心包样式（Tailwind + HeroUI） |
| `embed-demo.html` | — | 演示页 |

`package.json` `files: ["dist"]`，npm 仅发布 dist。老 `web-assistant.umd.css` / `.umd.js`（8月）为 library 模式遗留，`build:dist` 不覆盖（`emptyOutDir: false`）。

## 版本同步（强制）

- `package.json version` 必须与 `src/embed/fab-bootstrap.ts` 的 `CORE_VERSION` **一致**
- `CORE_VERSION` 用于核心资源 URL 的 `?v=` 版本参数强破浏览器/CDN 缓存
- 不一致 → 发布后 CDN 或浏览器仍命中旧核心包

## 发布流程（npm + CDN）

包名 `@whitenight_5/web-assistant`，jsdelivr CDN：

```
https://cdn.jsdelivr.net/npm/@whitenight_5/web-assistant@{version}/dist/web-assistant-core.umd.js
```

1. **提升版本**：`package.json` + `CORE_VERSION` → 0.0.XX
2. **登录**：`npm whoami` 确认（whitenight_5）
3. **发布**：`npm publish --access public`（`prepublishOnly` 自动 `build:dist`）
   - 2FA 时需 `--otp=xxxxx`（OTP 由用户提供，AI 不代持凭据）
   - scoped 包文档走异步处理：publish 返回 PUT 202 + `+ version` 后，元数据可能延迟几分钟才可查，**用 `registry.npmjs.org/包名/版本` 直查确认**，不要仅凭 `npm view` 缓存的旧 latest 判断失败
4. **验证**：jsdelivr 同步 1-2 分钟后，访问 CDN URL
5. **git**：commit（message 用版本号，如 `0.0.21`）→ tag `v0.0.21` → push main + tag
   - 排除发布无关文件：`.claude/settings.json`、`gen_user_guide.py`、`web-assistant用户操作手册.docx`
   - 提交须用户明确要求才执行

## 发布后核对单

- [ ] `npm view @whitenight_5/web-assistant version` = 目标版本
- [ ] registry 直查 `…/包名/目标版本` 返回 200 且 version 一致
- [ ] jsdelivr CDN URL 可访问
- [ ] local package.json 与 CORE_VERSION 一致
- [ ] git commit / tag / push 完成（若用户要求）