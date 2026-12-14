# 踩坑：git mv 对未跟踪文件失效

**症状**：文件重构（如从 `services/` 移到 `protocol/`）时执行 `git mv src/old.ts src/new.ts`，报错：

```
fatal: not under version control
```

**根因**：`git mv` 只能操作**已被 git 跟踪**的文件。新创建、从未 `git add` 的文件不在索引中，`git mv` 直接失败。

**修复**：

- 未跟踪文件 → 用普通 `mv`（git 会在下次 `git add -A` 时识别为"新增 + 删除"）：
  ```bash
  mv src/services/inquiry/host-form.ts src/protocol/host-form.ts
  ```
- 已跟踪文件才可用 `git mv`（保留历史）。

**涉及本次重构的一批移动**：`features/action-executor/actions/*` → `protocol/dom-actions/actions/`、`form-actions/*` → `protocol/dom-actions/form-actions/`、`services/host-form` → `protocol/host-form`、`lib/utils` → `utils`。

**顺带习惯**：文件移动后路径变化，TypeScript 缓存可能残留——文件→目录（Barrel）转换后需**重启 Vite dev server** 清除路径缓存。移动后先 Read 新路径文件再 Edit（否则报"File has not been read yet"）。