// FAB 静态资源（容器 ID + 样式 + 图标），与初始化逻辑分离
// 纯静态数据，无任何 DOM/运行时依赖

export const CONTAINER_ID = "web-assistant-shadow-host";

// FAB 按钮样式
export const FAB_STYLES = `
  #${CONTAINER_ID} {
    all: initial;
  }
  #${CONTAINER_ID} * {
    box-sizing: border-box;
  }
  .fab-button {
    position: fixed;
    bottom: calc(24px + env(safe-area-inset-bottom));
    right: 24px;
    z-index: 2147483647;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    border: none;
    background: var(--ai-primary);
    color: white;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 16px rgba(255, 100, 30, 0.3);
    transition: transform 0.2s ease, opacity 0.2s ease;
    font-size: 24px;
    line-height: 1;
  }
  .fab-button:hover {
    transform: scale(1.05);
  }
  .fab-button:active {
    transform: scale(0.95);
  }
  .fab-loading {
    position: fixed;
    bottom: calc(24px + env(safe-area-inset-bottom));
    right: 24px;
    z-index: 2147483647;
    width: 56px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .fab-spinner {
    width: 24px;
    height: 24px;
    border: 3px solid rgba(255, 100, 30, 0.2);
    border-top-color: var(--ai-primary);
    border-radius: 50%;
    animation: fab-spin 0.8s linear infinite;
  }
  @keyframes fab-spin {
    to { transform: rotate(360deg); }
  }
`;

// SVG 图标（四角星芒 ✦ —— AI 助手标记，核心加载前后统一使用）
export const ASSISTANT_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/></svg>`;