// FAB 按钮轻量入口
// 页面加载时仅渲染 FAB 按钮（纯 DOM API，无 React 依赖）
// 用户点击 FAB 后，动态加载核心包（React + 聊天界面）
//
// 核心包 CSS/JS 文件与脚本同目录，通过 scriptSrc 推导 URL

import { DEFAULT_THEME, type ThemeConfig } from "@/constants/theme";
import { CONTAINER_ID, FAB_STYLES, ASSISTANT_ICON } from "./fab-assets";

const MOUNT_ID = "web-assistant-mount";
const PORTAL_ID = "confirm-portal";
const CORE_LOADED_FLAG = "__web_assistant_core_loaded";

// 核心包版本（与 package.json 同步，发布新版本时更新；用于 core 资源 URL ?v= 强破缓存）
const CORE_VERSION = "0.0.22";

// 在模块顶层捕获脚本 URL（同步 <script> 执行时 document.currentScript 可靠）
const scriptSrc = (document.currentScript as HTMLScriptElement | null)?.src ?? "";
const baseUrl = scriptSrc ? scriptSrc.replace(/\/[^/]+\.js$/, "/") : "";

// 从 script 标签 data-* 属性读取用户配置
const userConfig: Record<string, unknown> = {};
try {
  const script = document.currentScript as HTMLScriptElement | null;
  const suggestionsRaw = script?.dataset.assistantSuggestions;
  if (suggestionsRaw) userConfig.suggestions = JSON.parse(suggestionsRaw);
  const devRaw = script?.dataset.assistantDev;
  if (devRaw !== undefined) userConfig.dev = devRaw;
  const themeRaw = script?.dataset.assistantTheme;
  if (themeRaw) userConfig.theme = JSON.parse(themeRaw);
} catch {
  console.warn("[web-assistant] data-* attribute parse failed, check the format (use double quotes)");
}
(globalThis as unknown as Record<string, unknown>).__web_assistant_config__ = userConfig;

const init = () => {
  if (document.getElementById(CONTAINER_ID)) return;

  // 1. 创建 Shadow DOM 容器
  const host = document.createElement("div");
  host.id = CONTAINER_ID;
  host.style.cssText = "position:relative;z-index:21474836479999999;";
  document.body.appendChild(host);

  const shadowRoot = host.attachShadow({ mode: "open" });

  // 注入主题色 CSS 变量（FAB 按钮 / 核心包样式消费 var(--ai-*)）
  // ShadowRoot 无 style 属性，改用 <style> 元素以 :host 定义变量，级联至内部所有元素
  const theme = { ...DEFAULT_THEME, ...(userConfig.theme as Partial<ThemeConfig> | undefined) };
  const themeStyle = document.createElement("style");
  themeStyle.textContent = `:host {
  --ai-primary: ${theme.primary};
  --ai-primary-content: ${theme.onPrimary};
  --ai-background: ${theme.background};
  --ai-foreground: ${theme.foreground};
  --ai-muted: ${theme.muted};
}`;
  shadowRoot.appendChild(themeStyle);

  // 2. 注入 FAB 样式
  const styleEl = document.createElement("style");
  styleEl.textContent = FAB_STYLES;
  shadowRoot.appendChild(styleEl);

  // 3. 创建 Portal 目标节点（ConfirmToolUI 弹窗渲染目标，暂不加入 DOM）
  const portalTarget = document.createElement("div");
  portalTarget.id = PORTAL_ID;
  portalTarget.style.cssText = "z-index:50;";

  // 4. 创建 React 挂载点（隐藏，核心包加载后使用）
  const mountPoint = document.createElement("div");
  mountPoint.id = MOUNT_ID;
  mountPoint.style.cssText = "position:fixed;bottom:0;right:0;z-index:9999999;display:none;";

  // 5. 创建模板容器（mountWidget 渲染到此容器，不影响 portalTarget 兄弟节点）
  const template = document.createElement("div");

  // 5. 渲染 FAB 按钮
  const fabButton = document.createElement("button");
  fabButton.className = "fab-button";
  fabButton.innerHTML = ASSISTANT_ICON;
  fabButton.setAttribute("aria-label", "Open AI Assistant");
  shadowRoot.appendChild(fabButton);

  // 6. 绑定点击事件 → 动态加载核心包
  const loadCore = () => {
    if ((globalThis as Record<string, unknown>)[CORE_LOADED_FLAG]) return;
    (globalThis as Record<string, unknown>)[CORE_LOADED_FLAG] = true;

    // 替换 FAB 为加载中动画
    const loader = document.createElement("div");
    loader.className = "fab-loading";
    loader.innerHTML = '<div class="fab-spinner"></div>';
    shadowRoot.replaceChild(loader, fabButton);

    // 加载核心 CSS
    const cssUrl = baseUrl + `web-assistant-core.umd.css?v=${CORE_VERSION}`;
    const linkEl = document.createElement("link");
    linkEl.rel = "stylesheet";
    linkEl.href = cssUrl;
    shadowRoot.appendChild(linkEl);

    // 加载核心 JS
    const jsUrl = baseUrl + `web-assistant-core.umd.js?v=${CORE_VERSION}`;
    const scriptEl = document.createElement("script");
    scriptEl.src = jsUrl;
    scriptEl.onload = () => {
      // 核心脚本挂载后，显示 mountPoint
      mountPoint.style.display = "";
      // 通知核心脚本：Shadow DOM 容器已就绪
      const event = new CustomEvent("web-assistant-core-ready", {
        detail: {
          shadowRoot,
          mountPoint,
          portalTarget,
          host
        }
      });
      document.dispatchEvent(event);
    };
    document.body.appendChild(scriptEl);
  };

  fabButton.addEventListener("click", loadCore);

  // 7. 将 mountPoint、portalTarget、template 加入 DOM（但 mountPoint 隐藏）
  mountPoint.appendChild(portalTarget);
  mountPoint.appendChild(template);
  shadowRoot.appendChild(mountPoint);
};

// 自动初始化
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
