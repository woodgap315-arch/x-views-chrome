# X Views Badge — x-views-chrome

中文 | [English](#english)

在 X（Twitter）网页版时间线每条帖子的操作栏里，紧挨着「喜欢 ♡」按钮右侧直接显示该帖的浏览量（如 `4576万`、`1,234`），鼠标悬停可看带千分位的精确数字。

作者 X（Twitter）：[@gpsma2025](https://x.com/gpsma2025)

## 功能

- 首页时间线、搜索、个人主页、列表等所有流式页面，每条帖子操作栏显示浏览量
- 详情页里的回复（含嵌套回复串）同样显示浏览量，按每条回复自己的帖子归属定位，不串位
- 兼容 2026 新版 X 前端（Tailwind + Base UI 重构版）与旧版前端
- 数字格式可选：自动跟随页面语言 / 完整数字（1,234）/ 缩写（1.2万、1.2K）
- 浏览量用醒目颜色标出，颜色可在弹窗里自选（预设色点 + 自定义取色器）；高级设置页提供 24 色调色板 + 自定义取色（默认 X 蓝 `#1d9bf0`）
- 数字动效可选：跳跃 / 闪烁 / 弹入 / 关闭（默认跳跃，系统开启“减少动态效果”时自动不动）
- 浏览量分级图标：按原始浏览量换用 5 档图标——普通 / 起量 / 热门 / 飙升 / 爆款（≥ 100 万，红色持续跳动），可关闭；内置 5 套图标模板（设置页可选）：**信号柱**（单柱/双柱/三柱/上升箭头/火焰）、**星芒**（一星/二星/三星/四角星芒/流星）、**徽章**（圆点/圆环/双环/钻石/王冠）、**小恶魔**（小角头/圆脸双角/坏笑恶魔脸/三叉戟/恶魔头）、**数字小人**（站立/挥手/蹦迪/侧踢/狂欢）——每套的爆款图标各不相同，统一红色跳动；数字小人每一档还有不同的跳舞动画（站立呼吸、挥手摇摆、蹦迪起跳、侧踢倾身、爆款狂欢摇摆）
- 高级设置页（弹窗点「高级设置」）：实时预览 5 档效果；5 套分级图标模板任选；24 色调色板选主色；自定义 4 个分级阈值（需严格递增）；每档单独配色或跟随主色；开关「显示互动率」——在浏览量后追加（回复+转帖+喜欢+收藏）÷ 浏览 的百分比
- 数据导出：弹窗或设置页一键把当前页帖子的链接、作者、浏览量、回复、转帖、喜欢、收藏、互动率导出为 CSV（带 BOM，Excel 直接打开）
- 在扩展弹窗中可开关插件、切换数字格式与动效，并查看当前页面的诊断信息；弹窗底部附作者 X（Twitter）：[@gpsma2025](https://x.com/gpsma2025)
- 界面支持中文 / English，跟随浏览器语言自动切换（`_locales/zh_CN`、`_locales/en`）
- 纯本地处理：不调用官方 API、不向任何外部服务器发送数据、无额外网络请求

## 安装（开发者模式加载）

1. 下载本仓库（Code → Download ZIP 并解压，或 `git clone`）
2. 打开 Chrome 的 `chrome://extensions/`，打开右上角「开发者模式」
3. 点击「加载已解压的扩展程序」，选择包含 `manifest.json` 的文件夹
4. 打开或刷新 x.com 即可（安装或更新后需刷新一次页面）

要求 Chrome 111+（Manifest V3、`world: "MAIN"` 内容脚本）。Edge 等 Chromium 内核浏览器同理。

## 工作原理

| 文件 | 运行环境 | 职责 |
| --- | --- | --- |
| `src/main.js` | 页面主世界（`document_start`） | 拦截 X 自身的 GraphQL 响应，递归找出推文对象里的 `views.count` / `ext_views.count`，通过 `postMessage` 交给内容脚本 |
| `src/content.js` | 隔离世界内容脚本 | 按帖子状态 ID 或操作栏 `aria-label`（如「…、45761491 次观看」）取得浏览量，在操作栏「喜欢」按钮右侧插入浏览量节点；MutationObserver 适配 SPA 切页与虚拟列表复用 |
| `src/content.css` | — | 贴近 X 原生灰字的样式 |
| `src/popup.*` | 扩展弹窗 | 开关、数字格式、当前页面诊断 |

细节：

- 浏览量来源有两条，互为兜底：接口响应里的 `views.count`（新）/ `ext_views.count`（旧），以及操作栏 `aria-label` 里的「N 次观看 / N views」
- 新版 X 前端没有 `data-testid` 和 `<time>`，插件改用 `article` + `data-engagement-action="reply|retweet|like|bookmark"` + `/status/<id>` 链接定位
- 图标直接复用 X 页面内的 SVG 雪碧图 `#icon-bar-chart`，不存在时退回内联路径
- 广告帖、详情页原生已显示浏览量的帖子不重复插入

## 权限

- `storage`：保存开关与格式设置（`chrome.storage.sync`）
- 站点仅限 `https://x.com/*` 与 `https://twitter.com/*`

## 目录结构

```
x-views-chrome/
├─ manifest.json
├─ icons/           16 / 48 / 128 图标
├─ _locales/        zh_CN 与 en 的界面文案
└─ src/
   ├─ main.js       页面主世界：接口响应拦截
   ├─ content.js    内容脚本：DOM 定位与注入
   ├─ content.css
   ├─ popup.html
   ├─ popup.css
   └─ popup.js
```

## 免责说明

本项目为个人自用的浏览器浏览增强工具，仅读取当前页面已加载的数据并在本地渲染，不修改 X 的任何请求与内容。X 的前端结构与接口字段可能随时调整，如遇不显示请先刷新页面；对外分发前请自行评估 X 服务条款及浏览器扩展商店政策。

---

# English

[中文](#x-浏览量直显x-views-chrome) | English

A Chrome extension that shows each post's view count right next to the Like (♡) button in the action bar on X (Twitter) web — on the home timeline, search results, profiles, lists and every other stream (`4576万`, `1,234`). Hover over the number to see the exact figure with thousands separators.

Author on X (Twitter): [@gpsma2025](https://x.com/gpsma2025)

## Features

- View counts on every post's action bar across timelines, search, profiles and lists
- Replies on tweet detail pages (including nested reply threads) also show view counts, matched to each reply's own tweet
- Works with both the 2026 redesigned X web frontend (Tailwind + Base UI rewrite) and the legacy frontend
- Number format options: Auto (follow page language) / Exact (`1,234`) / Compact (`1.2万`, `1.2K`)
- View counts are highlighted in a vivid color of your choice — preset swatches plus a custom color picker in the popup, and a 24-color palette plus custom picker on the advanced settings page (default X blue `#1d9bf0`)
- Count animation options: Bounce / Pulse / Pop in / Off (default Bounce; disabled automatically when the OS asks for reduced motion)
- Tiered view icons: 5 tiers based on the raw view count — Normal / Rising / Hot / Trending / Viral (≥ 1M, red and bouncing); can be turned off. Five icon templates to choose from on the settings page: **Signal bars** (1 bar / 2 bars / 3 bars / rising arrow / flame), **Stars** (1 star / 2 stars / 3 stars / sparkle / meteor), **Badge** (dot / ring / double ring / diamond / crown), **Little devil** (horned dot / horned face / grinning devil / trident / devil head) and **Dancing figures** (stand / wave / bounce / kick / party) — every template has its own viral icon, always red and bouncing; the dancing figures even dance differently at each tier (idle, wave, bounce, kick, party)
- Advanced settings page (popup → “More settings”): live preview of all 5 tiers; 5 tier-icon templates to pick from; 24-color palette for the main color; customize the 4 thresholds (must strictly increase); per-tier colors or follow the main color; optional engagement rate appended after the count — (replies + reposts + likes + bookmarks) ÷ views
- Data export: one-click CSV of posts on the current page (URL, author, views, replies, reposts, likes, bookmarks, engagement), UTF-8 BOM ready for Excel
- Popup with on/off toggle, format and animation selectors and live diagnostics for the current page; the popup footer links to the author on X: [@gpsma2025](https://x.com/gpsma2025)
- UI in Chinese / English, automatically following the browser language (`_locales/zh_CN`, `_locales/en`)
- Fully local: no official API calls, no data sent to any third-party server, no extra network requests

## Install (unpacked)

1. Download this repository (Code → Download ZIP and extract, or `git clone`)
2. Open `chrome://extensions/` in Chrome and enable **Developer mode** (top right)
3. Click **Load unpacked** and select the folder containing `manifest.json`
4. Open or refresh x.com — that's it (refresh once after installing or updating)

Requires Chrome 111+ (Manifest V3, `world: "MAIN"` content script). Other Chromium-based browsers such as Edge work the same way.

## How it works

| File | Context | Responsibility |
| --- | --- | --- |
| `src/main.js` | Page main world (`document_start`) | Intercepts X's own GraphQL responses, recursively collects `views.count` / `ext_views.count` from tweet objects and forwards them to the content script via `postMessage` |
| `src/content.js` | Isolated-world content script | Resolves a post's view count from the captured map by status ID, or falls back to the action bar's `aria-label` (e.g. `…、45761491 次观看`), then inserts a view-count node right after the Like button; a MutationObserver handles SPA navigation and virtualized list recycling |
| `src/content.css` | — | Styling that matches X's native secondary text color |
| `src/popup.*` | Extension popup | On/off toggle, number format, on-page diagnostics |

Notes:

- Two sources with mutual fallback: `views.count` (new) / `ext_views.count` (legacy) in API responses, and the "N 次观看 / N views" segment of the action bar's `aria-label`
- The redesigned X frontend has no `data-testid` attributes and no `<time>` elements, so the extension locates tweets via `article`, `data-engagement-action="reply|retweet|like|bookmark"` and `/status/<id>` links
- The icon reuses X's own SVG sprite `#icon-bar-chart` when present, with an inline path fallback
- Promoted posts and posts that already show native view counts on the detail page are skipped to avoid duplicates

## Permissions

- `storage`: saves the toggle and format preference (`chrome.storage.sync`)
- Restricted to `https://x.com/*` and `https://twitter.com/*`

## Project layout

```
x-views-chrome/
├─ manifest.json
├─ icons/           16 / 48 / 128 px icons
├─ _locales/        UI strings for zh_CN and en
└─ src/
   ├─ main.js       Page main world: API response interception
   ├─ content.js    Content script: DOM targeting and injection
   ├─ content.css
   ├─ popup.html
   ├─ popup.css
   └─ popup.js
```

## Disclaimer

This is a personal, read-only browsing enhancement tool. It only reads data already loaded by the page and renders it locally; it does not modify any of X's requests or content. X may change its frontend markup or API fields at any time — refresh the page if the counts stop appearing. Evaluate X's Terms of Service and browser extension store policies before redistributing.