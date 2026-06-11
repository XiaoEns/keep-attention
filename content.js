// content.js - Focus Defender：屏蔽B站/小红书/知乎首页推荐内容，支持 popup 开关控制
console.log("Focus Defender 已启动");

// ========== 工具函数 ==========

/** 获取当前站点对应的 storage key */
function getSiteKey() {
  const host = window.location.hostname;
  if (host.includes("bilibili.com")) return "bilibili";
  if (host.includes("xiaohongshu.com")) return "xiaohongshu";
  if (host.includes("zhihu.com")) return "zhihu";
  return null;
}

/** 获取当前网站的隐藏规则（CSS 选择器） */
function getHideCSS() {
  const host = window.location.hostname;
  if (host.includes("bilibili.com")) {
    return `
      .bili-feed4-layout,
      .fixed-channel-shim,
      .feed2,
      .header-channel
    `;
  }
  if (host.includes("xiaohongshu.com")) {
    return "#exploreFeeds";
  }
  if (host.includes("zhihu.com")) {
    return `
      .Topstory-container,
      .Topstory-main
    `;
  }
  return null;
}

/** 判断当前页面是否为首页（不含站点开关逻辑） */
function isHomePage() {
  const { pathname } = window.location;
  const host = window.location.hostname;
  if (host.includes("bilibili.com")) {
    return pathname === "/" || pathname === "/index.html";
  }
  if (host.includes("xiaohongshu.com")) {
    return pathname === "/explore" || pathname === "/";
  }
  if (host.includes("zhihu.com")) {
    return pathname === "/";
  }
  return false;
}

// ========== 状态与 DOM 操作 ==========

const siteKey = getSiteKey();

let styleTag = null;
// 默认 true，storage 读取完成后更新为真实值
let siteEnabled = true;

/** 注入或移除隐藏样式（同时检查首页 + 站点开关） */
function applyHide() {
  const shouldHide = isHomePage() && siteEnabled;
  if (shouldHide) {
    if (!styleTag) {
      const cssRules = getHideCSS();
      if (!cssRules) return;
      styleTag = document.createElement("style");
      styleTag.id = "focus-defender-style";
      styleTag.textContent = `${cssRules} { display: none !important; }`;
      (document.head || document.documentElement).appendChild(styleTag);
      console.log("Focus Defender: 已注入隐藏样式（首页）");
    }
  } else {
    if (styleTag) {
      styleTag.remove();
      styleTag = null;
      console.log("Focus Defender: 已移除隐藏样式（离开首页或站点已禁用）");
    }
  }
}

/** 将 style 移动到 <head> 中（如果存在且位置不对） */
function moveStyleToHead() {
  if (styleTag && document.head && styleTag.parentNode !== document.head) {
    document.head.appendChild(styleTag);
  }
}

// ========== 初始化：立即执行 + 异步读取 storage ==========

applyHide();
moveStyleToHead();

// 异步读取 storage，用真实开关状态覆盖默认值
chrome.storage.sync.get(null, (items) => {
  siteEnabled = items[siteKey] !== false; // undefined 视为 true（默认开启）
  applyHide();
});

// ========== 实时响应 popup 开关变化 ==========

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "sync") return;
  if (changes[siteKey]) {
    siteEnabled = changes[siteKey].newValue;
    applyHide();
  }
});

// ========== SPA 路由监听（B站、知乎内部跳转） ==========

let lastUrl = location.href;
const routeObserver = new MutationObserver(() => {
  const currentUrl = location.href;
  if (currentUrl !== lastUrl) {
    lastUrl = currentUrl;
    applyHide();
    moveStyleToHead();
  }
});
routeObserver.observe(document, { subtree: true, childList: true });

// 等待 head 出现后移动样式
if (!document.head) {
  document.addEventListener("DOMContentLoaded", moveStyleToHead);
}

// ========== DOM 恢复保护 ==========

const domObserver = new MutationObserver(() => {
  // 如果当前需要隐藏但样式标签意外丢失，重新注入
  if (isHomePage() && siteEnabled && !styleTag) {
    applyHide();
  }
});
if (document.body) {
  domObserver.observe(document.body, { childList: true, subtree: true });
} else {
  document.addEventListener("DOMContentLoaded", () => {
    domObserver.observe(document.body, { childList: true, subtree: true });
  });
}

// ========== 页面加载完成兜底 ==========

window.addEventListener("load", () => {
  applyHide();
  moveStyleToHead();
});
