// content.js - 修复 B 站 .header-channel 隐藏失效 + 知乎路由切换
console.log("Focus Defender 已启动（动态CSS修复版）");

let styleTag = null;

// 获取当前网站的隐藏规则（CSS 选择器）
function getHideCSS() {
  const host = window.location.hostname;
  if (host.includes("bilibili.com")) {
    // 将你要隐藏的所有选择器写在这里，确保 .header-channel 被包含
    return `
      .bili-feed4-layout,
      .fixed-channel-shim,
      .feed2,
      .header-channel
    `;
  }
  if (host.includes("xiaohongshu.com")) {
    return `#exploreFeeds`;
  }
  if (host.includes("zhihu.com")) {
    return `
      .Topstory-container,
      .Topstory-main
    `;
  }
  return null;
}

// 判断当前页面是否为首页
function needHide() {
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

// 注入或移除样式
function applyHide() {
  const shouldHide = needHide();
  if (shouldHide) {
    if (!styleTag) {
      const cssRules = getHideCSS();
      if (!cssRules) return;
      styleTag = document.createElement("style");
      styleTag.id = "focus-defender-style";
      // 使用 !important 确保优先级
      styleTag.textContent = `${cssRules} { display: none !important; }`;
      // 尽可能早地添加到 DOM
      (document.head || document.documentElement).appendChild(styleTag);
      console.log("✅ 已注入隐藏样式（首页）");
    }
  } else {
    if (styleTag) {
      styleTag.remove();
      styleTag = null;
      console.log("🔓 已移除隐藏样式（离开首页）");
    }
  }
}

// 将 style 移动到 <head> 中（如果存在）
function moveStyleToHead() {
  if (styleTag && document.head && styleTag.parentNode !== document.head) {
    document.head.appendChild(styleTag);
  }
}

// 立即执行（此时可能还没有 head，会添加到 documentElement）
applyHide();
moveStyleToHead();

// 等待 head 出现后移动样式
if (!document.head) {
  document.addEventListener("DOMContentLoaded", moveStyleToHead);
}

// 监听 SPA 路由变化（解决知乎、B站内部跳转）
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

// 额外监听 DOM 变化，防止动态插入的内容没被样式覆盖（虽然样式已够，但双重保险）
const domObserver = new MutationObserver(() => {
  // 如果当前需要隐藏但样式标签意外丢失，重新注入
  if (needHide() && !styleTag) {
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

// 页面完全加载后再确保一次
window.addEventListener("load", () => {
  applyHide();
  moveStyleToHead();
});
