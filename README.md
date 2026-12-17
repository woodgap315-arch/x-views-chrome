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
- 在线更新检查：弹窗显示当前版本，点「检查更新」或每 6 小时自动检查更新服务器；发现新版本时弹窗高亮提示、扩展图标显示 `NEW` 角标，并可一键下载新版本压缩包（下载后解压覆盖插件目录，在 `chrome://extensions/` 点「重新加载」即完成升级）
- 界面支持中文 / English，跟随浏览器语言自动切换（`_locales/zh_CN`、`_locales/en`）
- 隐私：浏览数据只在本地解析与渲染，不向任何第三方发送；仅在检查更新时向作者自建的腾讯云服务器发送当前版本号（不含任何 X 数据），下载统计只记录下载次数与混淆后的 IP 指纹
- 作者自建下载统计后台（`server/`，部署在腾讯云）：`/xviews/download` 每次下载计数，统计页 `/xviews/admin` 需管理密钥才能查看（累计下载、今日、近 7/30 天、独立 IP、按版本、近 14 天趋势、最近记录）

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
| `src/background.js` | 后台 Service Worker | 每 6 小时或收到消息时请求 `/xviews/latest.json` 检查更新，有新版本时设置 `NEW` 角标并缓存结果 |
| `src/popup.*` | 扩展弹窗 | 开关、数字格式、版本与检查更新、当前页面诊断 |
| `server/` | 腾讯云 `/opt/x-views-badge/` | Flask 统计与发布服务：`latest.json`、`download` 计数下载、`admin` 密钥保护后台 |

细节：

- 浏览量来源有两条，互为兜底：接口响应里的 `views.count`（新）/ `ext_views.count`（旧），以及操作栏 `aria-label` 里的「N 次观看 / N views」
- 新版 X 前端没有 `data-testid` 和 `<time>`，插件改用 `article` + `data-engagement-action="reply|retweet|like|bookmark"` + `/status/<id>` 链接定位
- 图标直接复用 X 页面内的 SVG 雪碧图 `#icon-bar-chart`，不存在时退回内联路径
- 广告帖、详情页原生已显示浏览量的帖子不重复插入

## 权限

- `storage`：保存开关与格式设置（`chrome.storage.sync`）、缓存更新检查结果（`chrome.storage.local`）
- `alarms`：每 6 小时检查一次新版本
- 站点权限：仅 `https://x.com/*`、`https://twitter.com/*` 与作者更新服务器 `https://43-156-84-100.sslip.io/*`
- `server/` 后台依赖：Python 3 + Flask + SQLite（标准库）；下载统计数据库只存时间、版本、加盐 IP 哈希与 UA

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
   ├─ background.js 后台：更新检查与 NEW 角标
   ├─ popup.html
   ├─ popup.css
   └─ popup.js
server/
   ├─ xviews_stats.py  腾讯云 Flask 服务：版本发布、下载计数、后台 API
   └─ admin.html       密钥保护的下载统计后台页面
tools/
   └─ update.ps1       Windows 一键更新：查最新版 → 下载 → 解压覆盖插件目录
```

## 在线更新与下载统计

- 更新地址（腾讯云，Caddy 443 反代）：`https://43-156-84-100.sslip.io/xviews/latest.json`；下载：`https://43-156-84-100.sslip.io/xviews/download`；后台：`https://43-156-84-100.sslip.io/xviews/admin`（需管理密钥，密钥只存在服务器 `/opt/x-views-badge/config.json`，不进仓库）
- 未上架 Chrome 应用商店的未打包扩展，Chrome 不允许静默自更新；因此采用「自动检查更新 + 角标提示 + 弹窗一键下载」，Windows 用户也可运行 `pwsh tools\update.ps1 -Dir <插件目录>` 一键下载并覆盖，之后在 `chrome://extensions/` 点「重新加载」
- 发布新版本：改 `manifest.json` 版本号 → 打包 `x-views-chrome-<版本>.zip` → 与 `releases/latest.json` 一起上传到 `/opt/x-views-badge/releases/`（`latest.json` 字段：`name/version/publishedAt/notes/file/downloadUrl`），扩展端 6 小时内或打开弹窗时即可感知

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
- Popup with on/off toggle, format and animation selectors, live diagnostics for the current page, plus version info and an update checker (new-version banner, `NEW` badge, one-click download); the popup footer links to the author on X: [@gpsma2025](https://x.com/gpsma2025)
- Update check: the popup shows the current version; it checks the update server on open (throttled to once per 10 minutes), the background service worker checks every 6 hours, and the toolbar icon shows a `NEW` badge when an update is available — download the new zip, extract over the extension folder and click Reload in `chrome://extensions/` (Chrome only auto-updates extensions installed from the Chrome Web Store)
- UI in Chinese / English, automatically following the browser language (`_locales/zh_CN`, `_locales/en`)
- Privacy: view data is parsed and rendered locally and never sent to third parties; only your current version number is sent to the author's self-hosted Tencent Cloud update server when checking for updates, and the download counter stores only counts and a salted IP fingerprint
- Self-hosted download stats backend (`server/`, deployed on Tencent Cloud): `/xviews/download` counts each download; the admin page `/xviews/admin` requires the admin key (total, today, 7/30-day counts, unique IPs, per-version, 14-day trend, recent rows)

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
| `src/background.js` | Background service worker | Checks `/xviews/latest.json` every 6 hours (or on request), sets the `NEW` badge when an update exists and caches the result |
| `src/popup.*` | Extension popup | On/off toggle, number format, version + update check, on-page diagnostics |
| `server/` | Tencent Cloud `/opt/x-views-badge/` | Flask stats & release service: `latest.json`, `download` (counted), key-protected `admin` page |

Notes:

- Two sources with mutual fallback: `views.count` (new) / `ext_views.count` (legacy) in API responses, and the "N 次观看 / N views" segment of the action bar's `aria-label`
- The redesigned X frontend has no `data-testid` attributes and no `<time>` elements, so the extension locates tweets via `article`, `data-engagement-action="reply|retweet|like|bookmark"` and `/status/<id>` links
- The icon reuses X's own SVG sprite `#icon-bar-chart` when present, with an inline path fallback
- Promoted posts and posts that already show native view counts on the detail page are skipped to avoid duplicates

## Permissions

- `storage`: saves the toggle and format preference (`chrome.storage.sync`) and caches update-check results (`chrome.storage.local`)
- `alarms`: checks for a new version every 6 hours
- Host permissions: only `https://x.com/*`, `https://twitter.com/*` and the author's update server `https://43-156-84-100.sslip.io/*`
- `server/` runtime: Python 3 + Flask + SQLite (stdlib); the stats DB stores only timestamp, version, salted IP hash and UA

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
   ├─ background.js Service worker: update check + NEW badge
   ├─ popup.html
   ├─ popup.css
   └─ popup.js
server/
   ├─ xviews_stats.py  Tencent Cloud Flask service: release info, download counter, admin API
   └─ admin.html       Key-protected download stats dashboard
tools/
   └─ update.ps1       One-click Windows updater: check → download → extract over the extension folder
```

## Updates & download stats

- Endpoints (Tencent Cloud, reverse-proxied by Caddy on 443): update info `https://43-156-84-100.sslip.io/xviews/latest.json`; download `https://43-156-84-100.sslip.io/xviews/download`; admin `https://43-156-84-100.sslip.io/xviews/admin` (admin key required; the key lives only in `/opt/x-views-badge/config.json` on the server and is never committed)
- Chrome does not allow unpacked extensions outside the Chrome Web Store to silently self-update, so the extension does an automatic update check with a `NEW` badge and a one-click download in the popup; on Windows you can run `pwsh tools\update.ps1 -Dir <extension folder>` to fetch and overlay the new version, then click Reload in `chrome://extensions/`
- Publishing a release: bump `manifest.json` → build `x-views-chrome-<version>.zip` → upload it with `releases/latest.json` to `/opt/x-views-badge/releases/` (`latest.json` fields: `name/version/publishedAt/notes/file/downloadUrl`); clients pick it up within 6 hours or when the popup opens

## Disclaimer

This is a personal, read-only browsing enhancement tool. It only reads data already loaded by the page and renders it locally; it does not modify any of X's requests or content. X may change its frontend markup or API fields at any time — refresh the page if the counts stop appearing. Evaluate X's Terms of Service and browser extension store policies before redistributing.