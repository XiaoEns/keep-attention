# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

**Focus Defender** — Chrome/Edge 浏览器扩展（Manifest V3），通过注入 CSS `display: none !important` 来屏蔽 B站、小红书、知乎首页的推荐内容/信息流。用户可通过工具栏 popup 弹窗独立控制每个站点的开关。

## 开发与调试

- 没有构建系统、依赖或测试框架。直接编辑源文件。
- **加载扩展**: 打开 `chrome://extensions/`（或 `edge://extensions/`），开启"开发者模式"，点击"加载已解压的扩展"，选择仓库根目录。
- **调试 content script**: 打开目标网站 → F12 → Console，查看以 "Focus Defender" 开头的日志。
- **调试 popup**: 右键点击扩展图标 → "检查弹出内容"（或先在 `chrome://extensions/` 开启 popup 调试）。
- **修改后刷新**: 在 `chrome://extensions/` 中点击扩展的刷新图标，然后刷新目标网站页面。注意 popup 修改也需要刷新扩展。
- **清除 storage 测试默认状态**: 在 `chrome://extensions/` → Focus Defender → "详细信息" → "扩展程序选项" 中清除 storage，或在 Console 执行 `chrome.storage.sync.clear()`。

## 架构

### 文件结构

| 文件 | 职责 |
|---|---|
| [manifest.json](manifest.json) | 扩展声明：权限（storage）、host_permissions、content_scripts 注入配置、action popup 入口、图标路径 |
| [content.js](content.js) | 核心逻辑：判断首页 + 读取站点开关 → 注入/移除隐藏 CSS。响应 storage 变化、SPA 路由、DOM 恢复 |
| [popup.html](popup.html) | Popup 弹窗 UI：深色主题，三个 toggle switch（哔哩哔哩 / 小红书 / 知乎），内联 CSS |
| [popup.js](popup.js) | Popup 交互：读取 `chrome.storage.sync` 渲染开关状态，切换时写回 storage |
| [icons/](icons/) | 三个尺寸的 SVG 图标（16/48/128），来源 Heroicons shield-check（MIT 许可） |

### Storage 数据结构

```json
{ "bilibili": true, "xiaohongshu": true, "zhihu": true }
```

- 存储在 `chrome.storage.sync`（跨设备同步，上限 100KB）
- 代码中 `items[key] !== false` 处理默认值：`undefined`（首次安装）视为开启
- Popup 负责写入，Content script 通过 `chrome.storage.onChanged` 实时响应

### content.js 核心逻辑

| 函数 | 职责 |
|---|---|
| `getSiteKey()` | `hostname` → storage key 映射（`"bilibili"` / `"xiaohongshu"` / `"zhihu"`） |
| `getHideCSS()` | 返回当前站点需要隐藏的 CSS 选择器（逗号分隔） |
| `isHomePage()` | 仅判断 URL 是否为首页，不含业务逻辑。B站匹配 `/` 和 `/index.html`，小红书匹配 `/explore` 和 `/`，知乎匹配 `/` |
| `applyHide()` | 核心状态切换：当 `isHomePage() && siteEnabled` 时注入 `<style id="focus-defender-style">`，否则移除 |

### 触发时机（共 6 个触发点）

1. **脚本加载时立即执行** — `siteEnabled` 默认 `true`，瞬间生效；storage 回调随后纠正真实值
2. **storage 异步回调** — 补充 1，用真实开关状态覆盖默认值
3. **`chrome.storage.onChanged`** — 用户在 popup 切换开关时实时响应（无需刷新页面），仅响应 `changes[siteKey]`（其他站点变更不影响当前页面）
4. **`MutationObserver` 监听 URL 变化** — 覆盖 SPA 路由切换（知乎、B站内部链接跳转）
5. **`MutationObserver` 监听 DOM 恢复** — 样式标签被意外移除时自动恢复，条件增加 `siteEnabled` 检查
6. **`window.load` 事件** — 页面完全加载后最后一次确保

### 添加新站点

1. 在 [manifest.json](manifest.json) 的 `content_scripts.matches` 和 `host_permissions` 中添加新域名。
2. 在 [content.js](content.js) 的 `getSiteKey()` 中添加 hostname → key 映射。
3. 在 [content.js](content.js) 的 `isHomePage()` 中添加首页路径匹配逻辑。
4. 在 [content.js](content.js) 的 `getHideCSS()` 中添加需要隐藏的 CSS 选择器。
5. 在 [popup.html](popup.html) 中添加对应的 toggle switch。
6. 在 [popup.js](popup.js) 的 `SITE_KEYS` 数组中添加新 key。
