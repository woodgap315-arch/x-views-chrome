# X 浏览量直显（x-views-chrome）

在 X（Twitter）网页版时间线每条帖子的操作栏里，紧挨着「喜欢 ♡」按钮右侧直接显示该帖的浏览量（如 `4576万`、`1,234`），鼠标悬停可看带千分位的精确数字。

## 功能

- 首页时间线、搜索、个人主页、列表等所有流式页面，每条帖子操作栏显示浏览量
- 兼容 2026 新版 X 前端（Tailwind + Base UI 重构版）与旧版前端
- 数字格式可选：自动跟随页面语言 / 完整数字（1,234）/ 缩写（1.2万、1.2K）
- 在扩展弹窗中可开关插件、切换数字格式，并查看当前页面的诊断信息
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