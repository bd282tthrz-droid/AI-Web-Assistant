# 踩坑：scoped 包发布 /* 202 异步 + CORE_VERSION 缓存

**症状**：`npm publish` 输出 `+ @whitenight_5/web-assistant@0.0.21`，但随即 `npm view @whitenight_5/web-assistant version` 仍显示旧版 `0.0.20`，或 `npm view 包@0.0.21` 报 404。

**根因 1（异步落库）**：npmjs 新版后端对 scoped 包文档做**异步处理**，publish 返回 PUT 202（Accepted）+ exit 0 即代表 tarball 已受理，但元数据需数秒~数分钟才对外可见。此时 `npm view` 命中本地缓存或 CDN 旧快照，**不是发布失败**。

**判断不失败的方法（不要仅信 `npm view`）**：直查具体版本端点

```bash
node -e "const https=require('https');https.get('https://registry.npmjs.org/@whitenight_5%2Fweb-assistant/0.0.21',r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>console.log(r.statusCode, d.slice(0,80)))})"
# 200 → 已入版
```

**根因 2（版本不同步）**：`package.json version` 与新发的 `src/embed/fab-bootstrap.ts` `CORE_VERSION` 若不一致，核心包资源 URL `web-assistant-core.umd.js?v=<CORE_VERSION>` 会命中 CDN/浏览器缓存，线上拿到旧包 —— 两者**必须同步**。

**验证**：`npm view 包 dist-tags --json` 应变最新；jsdelivr URL 1-2 分钟后可访问。

**协作边界**：2FA OTP 由用户提供，AI 不代持凭据；`git commit/tag/push` 用户明确要求才执行。