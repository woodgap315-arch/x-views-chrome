// X 浏览量直显 —— 隔离世界内容脚本
// 职责：接收主世界脚本提取到的浏览量（或从操作栏 aria-label 解析），在每条帖子的操作栏
// “喜欢 ♡”按钮右侧插入浏览量节点。
// 兼容 2026 新版 X 前端（article 无 data-testid、操作栏用 data-engagement-action 标记）
// 与旧版前端（data-testid="reply"/"like"/"bookmark"）。
(() => {
  'use strict';

  const SOURCE = 'x-views';
  const views = new Map(); // tweetId -> count(number)
  const settings = {
    enabled: true,
    format: 'auto',
    color: '#1d9bf0',
    anim: 'bounce',
    tiers: true,
    thresholds: [1000, 10000, 100000, 1000000],
    tierColors: ['', '', '', '', '#ff2e1a'],
    engagement: false,
    tierIconSet: 'signal',
  };
  const DEFAULTS = {
    enabled: true,
    format: 'auto',
    color: '#1d9bf0',
    anim: 'bounce',
    tiers: true,
    thresholds: [1000, 10000, 100000, 1000000],
    tierColors: ['', '', '', '', '#ff2e1a'],
    engagement: false,
    tierIconSet: 'signal',
  };
  const DEFAULT_COLOR = '#1d9bf0';
  const DEFAULT_THRESHOLDS = [1000, 10000, 100000, 1000000];
  const DEFAULT_TIER_COLORS = ['', '', '', '', '#ff2e1a'];
  const ANIMS = ['none', 'bounce', 'pulse', 'pop'];

  function normColor(c) {
    return /^#[0-9a-f]{6}$/i.test(String(c || '')) ? String(c) : DEFAULT_COLOR;
  }

  function normAnim(a) {
    return ANIMS.indexOf(a) !== -1 ? a : 'bounce';
  }

  // 4 个阈值必须为正整数且严格递增，不合法时回退默认
  function normThresholds(arr) {
    if (Array.isArray(arr) && arr.length === 4) {
      const nums = arr.map((v) => Math.floor(Number(v)));
      let ok = nums.every((n) => Number.isFinite(n) && n >= 1);
      for (let i = 1; ok && i < 4; i++) if (nums[i] <= nums[i - 1]) ok = false;
      if (ok) return nums;
    }
    return DEFAULT_THRESHOLDS.slice();
  }

  // 5 档颜色：'' 表示跟随主色（爆款默认红色）
  function normTierColors(arr) {
    const out = DEFAULT_TIER_COLORS.slice();
    if (Array.isArray(arr)) {
      for (let i = 0; i < 5; i++) {
        const v = String(arr[i] || '');
        out[i] = v === '' ? (i === 4 ? DEFAULT_TIER_COLORS[4] : '') : /^#[0-9a-f]{6}$/i.test(v) ? v : out[i];
      }
    }
    return out;
  }
  const ARTICLES_SEL = 'article, [role="article"], [data-testid="tweet"]';

  const FALLBACK_ICON_PATHS =
    '<path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z"></path>';

  // ---------- 浏览量分级图标 ----------
  // 5 档：普通 → 起量 → 热门 → 飙升 → 爆款（火焰）
  // 阈值按原始浏览量数字判定，与显示格式和页面语言无关
  // 5 套图标模板，可在设置页选择（settings.tierIconSet）：
  //   signal 信号柱（默认）：单柱 / 双柱 / 三柱 / 上升折线箭头 / 燃烧火焰
  //   star   星芒：一星 / 二星 / 三星 / 四角星芒 / 流星
  //   badge  徽章：圆点 / 圆环 / 双环靶心 / 钻石 / 王冠
  //   devil  小恶魔：小角头 / 圆脸双角 / 坏笑恶魔脸 / 三叉戟 / 恶魔头
  //   dancer 数字小人：站立 / 挥手 / 蹦迪 / 侧踢 / 狂欢（各档跳舞动作不同，见 content.css）
  // 每套的 LV.4 爆款图标各不相同，但统一走样式里的红色 + 持续跳动（xviews-fire）

  // LV.4 爆款：燃烧的火焰（红色外焰 + 橙黄色内焰，配合样式里的持续跳动动画），三套模板共用
  const FLAME_ICON =
    '<path d="M12.4 2.3c.5 2.7 2.2 4.6 3.7 6.2 1.7 1.8 3.1 3.7 3.1 6.2A7.2 7.2 0 0 1 12 21.9a7.2 7.2 0 0 1-7.2-7.2c0-2.4 1.2-4.4 2.8-5.9.4 1.5 1.2 2.5 2.3 3-.7-3.4.1-6.9 1.5-9.5z"></path>' +
    '<path fill="#ffc531" d="M12 20a3.2 3.2 0 0 0 3.3-3.3c0-1.7-1.2-2.8-2-4.2-.9 1-2.6 1.5-3.4 2.8-.4.7-.6 1.4-.6 2A3.2 3.2 0 0 0 12 20z"></path>';

  // 五角星基础路径（用于星芒模板的单颗 / 两颗 / 三颗组合）
  const STAR_PATH =
    'M12 2.2l3 6.2 6.8.9-5 4.8 1.2 6.8L12 17.6l-6 3.3 1.2-6.8-5-4.8 6.8-.9z';
  function starAt(cx, cy, s) {
    return (
      '<path transform="translate(' +
      (cx - 12 * s).toFixed(2) +
      ' ' +
      (cy - 12 * s).toFixed(2) +
      ') scale(' +
      s +
      ')" d="' +
      STAR_PATH +
      '"></path>'
    );
  }

  const ICON_SETS = {
    // 模板 A：信号柱
    signal: [
      '<rect x="8.5" y="10.5" width="7" height="10.5" rx="1.8"></rect>',
      '<rect x="5" y="12.5" width="6" height="8.5" rx="1.6"></rect><rect x="13" y="6.5" width="6" height="14.5" rx="1.6"></rect>',
      '<rect x="3.5" y="13" width="4.6" height="8" rx="1.3"></rect><rect x="9.7" y="8.6" width="4.6" height="12.4" rx="1.3"></rect><rect x="15.9" y="3.8" width="4.6" height="17.2" rx="1.3"></rect>',
      '<path d="M3.5 16.8 9.2 11.2l4 3.6 6.6-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path><path d="M14.8 7.4h5.6V13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>',
      FLAME_ICON,
    ],
    // 模板 B：星芒
    star: [
      STAR_PATH,
      starAt(6.5, 12, 0.62) + starAt(17.5, 12, 0.62),
      starAt(4.9, 12, 0.48) + starAt(12, 12, 0.48) + starAt(19.1, 12, 0.48),
      '<path d="M12 2c.7 5.6 4.4 9.3 10 10-5.6.7-9.3 4.4-10 10-.7-5.6-4.4-9.3-10-10 5.6-.7 9.3-4.4 10-10z"></path><circle cx="19.6" cy="4.6" r="1.5"></circle>',
      // LV.4 爆款：流星（右上大星 + 左下三道尾迹）
      '<g transform="translate(8.84 1.24) scale(0.58)"><path d="' +
        STAR_PATH +
        '"></path></g><path d="M2.6 14.6 8.8 12.2M3.4 19.6 10.2 16.8M8.6 21.4 12.4 19.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>',
    ],
    // 模板 C：徽章
    badge: [
      '<circle cx="12" cy="12" r="3.4"></circle>',
      '<circle cx="12" cy="12" r="6.4" fill="none" stroke="currentColor" stroke-width="2.4"></circle>',
      '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"></circle><circle cx="12" cy="12" r="4.2"></circle>',
      '<path d="M7.4 3.2h9.2l4.8 6.4L12 21.4 2.6 9.6z"></path><path d="M2.6 9.6h18.8M9.2 9.6 12 21.4l2.8-11.8M7.4 3.2l1.8 6.4M16.6 3.2l-1.8 6.4" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.1" stroke-linejoin="round"></path>',
      // LV.4 爆款：王冠
      '<path d="M3 8.6 7.4 12 12 4.4 16.6 12 21 8.6l-1.7 10.2H4.7z"></path><rect x="4.7" y="19.6" width="14.6" height="2.1" rx="1.05"></rect><circle cx="3" cy="7.2" r="1.5"></circle><circle cx="12" cy="3.8" r="1.7"></circle><circle cx="21" cy="7.2" r="1.5"></circle>',
    ],
    // 模板 D：小恶魔（有趣风格，尖角 + 坏笑 + 三叉戟）
    devil: [
      // LV.0 小角头：小圆脑袋 + 两只小尖角
      '<circle cx="12" cy="14.8" r="4.4"></circle><path d="M8.9 11.5 8.1 6.8l3.4 2.7zM15.1 11.5l.8-4.7-3.4 2.7z"></path>',
      // LV.1 圆脸双角：线条脑袋 + 双角 + 豆豆眼
      '<circle cx="12" cy="14.2" r="6.4" fill="none" stroke="currentColor" stroke-width="2.2"></circle><path d="M7.6 10.2 6.4 4.8l4.4 2.9zM16.4 10.2l1.2-5.4-4.4 2.9z"></path><circle cx="9.7" cy="13.8" r="1.35"></circle><circle cx="14.3" cy="13.8" r="1.35"></circle>',
      // LV.2 坏笑恶魔脸：圆脸 + 双角 + 眼睛 + 上扬坏笑
      '<circle cx="12" cy="14" r="7" fill="none" stroke="currentColor" stroke-width="2.2"></circle><path d="M7 9.6 5.6 4l4.8 3.1zM17 9.6l1.4-5.6-4.8 3.1z"></path><circle cx="9.5" cy="13.2" r="1.45"></circle><circle cx="14.5" cy="13.2" r="1.45"></circle><path d="M8.6 16.8c1.7 1.9 5.1 1.9 6.8 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"></path>',
      // LV.3 三叉戟（恶魔草叉）
      '<path d="M12 3.4v17.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"></path><path d="M6 4v4.6c0 2.9 2.6 4.8 6 4.8s6-1.9 6-4.8V4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"></path><path d="M12 2.6l1.6 3h-3.2z"></path>',
      // LV.4 爆款：恶魔头（双角 + 镂空眼睛 + 咧嘴坏笑，红色持续跳动）
      '<path d="M6.6 9.4 4.8 2.6l5.2 3.5zM17.4 9.4l1.8-6.8-5.2 3.5z"></path><path fill-rule="evenodd" d="M12 4.2c-4.7 0-8.2 3.4-8.2 7.7 0 4.8 3.6 8.3 8.2 8.3s8.2-3.5 8.2-8.3c0-4.3-3.5-7.7-8.2-7.7zM9.3 12.1a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM14.7 12.1a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM8.3 16.1c1.3 2.1 6.1 2.1 7.4 0-.3 2.3-1.9 3.6-3.7 3.6s-3.4-1.3-3.7-3.6z"></path>',
    ],
    // 模板 E：数字小人（每个档位一个小人姿势，配合 CSS 里各档不同的跳舞动画）
    // 动画由 content.css 按 [data-icon-set="dancer"] + data-tier 驱动：站立 / 挥手 / 蹦迪 / 侧踢 / 狂欢
    dancer: [
      // LV.0 站立：双手自然下垂，轻轻呼吸
      '<circle cx="12" cy="5.2" r="2.6"></circle><path d="M12 7.8v6.4M12 9.6 8.6 12.4M12 9.6l3.4 2.8M12 14.2 9 20M12 14.2l3 5.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      // LV.1 挥手：一手下垂一手高举
      '<circle cx="12" cy="5.2" r="2.6"></circle><path d="M12 7.8v6.2M12 9.8 8.4 13M12 9.8l4.2-3.8M12 14 9.4 20M12 14l3 5.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      // LV.2 蹦迪：双手举起，单腿弯起
      '<circle cx="12" cy="4.8" r="2.6"></circle><path d="M12 7.4v5.6M12 9.2 7.6 5.6M12 9.2l4.4-3.6M12 13l-2.8 6.6M12 13l3.8 1.8-.8 4.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      // LV.3 侧踢：一臂平伸一臂上扬，侧腿踢出
      '<circle cx="12" cy="4.8" r="2.6"></circle><path d="M12 7.4v5.6M12 9.4 6.6 8.6M12 9.4l5.2-3.4M12 13l-2.6 6.6M12 13l6.4-1.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      // LV.4 爆款：大字跳狂欢，双手双脚张开 + 周围小灯点（红色 + 高频舞动）
      '<circle cx="12" cy="4.9" r="2.6"></circle><path d="M12 7.5v5.2M12 9 6.8 4.4M12 9l5.2-4.6M12 12.7 6.8 19.4M12 12.7l5.2 6.7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="3.8" cy="8.6" r="1"></circle><circle cx="20.2" cy="8.6" r="1"></circle><circle cx="12" cy="21.4" r=".9"></circle>',
    ],
  };
  const ICON_SET_KEYS = ['signal', 'star', 'badge', 'devil', 'dancer'];

  function normIconSet(s) {
    return ICON_SET_KEYS.indexOf(s) !== -1 ? s : 'signal';
  }

  function currentIconSet() {
    return ICON_SETS[normIconSet(settings.tierIconSet)];
  }

  const TIERS = [
    { zh: '普通', en: 'Normal' },
    { zh: '起量', en: 'Rising' },
    { zh: '热门', en: 'Hot' },
    { zh: '飙升', en: 'Trending' },
    { zh: '爆款', en: 'Viral' },
  ];

  function tierIndexOf(n) {
    const th = normThresholds(settings.thresholds);
    let idx = 0;
    for (let i = 0; i < th.length; i++) {
      if (n >= th[i]) idx = i + 1;
    }
    return idx;
  }

  // 某一档的图标颜色：'' 表示跟随主色
  function tierColorOf(idx) {
    const tc = normTierColors(settings.tierColors);
    if (idx === 4 && !tc[4]) return DEFAULT_TIER_COLORS[4];
    return tc[idx] || '';
  }

  // 互动率 =（回复 + 转帖 + 喜欢 + 收藏）÷ 浏览
  function engagementOf(counts, viewsCount) {
    if (!counts || !viewsCount || viewsCount <= 0) return null;
    let sum = 0;
    let has = false;
    for (const k of ['replies', 'reposts', 'likes', 'bookmarks']) {
      if (typeof counts[k] === 'number') {
        sum += counts[k];
        has = true;
      }
    }
    if (!has) return null;
    return (sum / viewsCount) * 100;
  }

  function formatPct(p) {
    if (p === null || !Number.isFinite(p)) return '';
    if (p >= 100) return Math.round(p) + '%';
    if (p >= 10) return (Math.round(p * 10) / 10).toString().replace(/\.0$/, '') + '%';
    return (Math.round(p * 10) / 10).toFixed(1) + '%';
  }

  // 从操作栏 aria-label 解析各项互动数，例如：
  // “120 条回复、30 次转帖、500 次喜欢、33230 次收藏、880000 次观看”
  function parseAriaCounts(group) {
    const label = group.getAttribute('aria-label') || '';
    if (!label) return null;
    const pick = (re) => {
      const m = label.match(re);
      return m ? parseShorthand(m[1]) : null;
    };
    const out = {
      replies: pick(/([\d.,]+\s*[KMB万千亿]?)\s*(?:条回复|回复|repl(?:y|ies))/i),
      reposts: pick(/([\d.,]+\s*[KMB万千亿]?)\s*(?:次转帖|转帖|转推|次转发|转发|reposts?|retweets?)/i),
      likes: pick(/([\d.,]+\s*[KMB万千亿]?)\s*(?:次喜欢|喜欢|次点赞|点赞|likes?)/i),
      bookmarks: pick(/([\d.,]+\s*[KMB万千亿]?)\s*(?:次收藏|收藏|bookmarks?)/i),
    };
    if (out.replies === null && out.reposts === null && out.likes === null && out.bookmarks === null) return null;
    return out;
  }

  function tierName(idx) {
    return isZh() ? TIERS[idx].zh : TIERS[idx].en;
  }

  // 根据设置与档位返回 <svg> 内部内容
  function iconInner(tierIdx) {
    if (settings.tiers) return currentIconSet()[tierIdx];
    // 关闭分级图标时沿用原版单一柱状图（优先复用 X 页面里的雪碧图）
    if (document.getElementById('icon-bar-chart')) return '<use href="#icon-bar-chart"></use>';
    return FALLBACK_ICON_PATHS;
  }

  // ---------- 数字格式化 ----------

  function isZh() {
    const lang = (document.documentElement.lang || navigator.language || 'zh').toLowerCase();
    return lang.indexOf('zh') === 0;
  }

  function trimNum(x) {
    return (Math.round(x * 10) / 10).toString().replace(/\.0$/, '');
  }

  function formatCount(n) {
    const mode = settings.format || 'auto';
    const zh = isZh();

    if (mode === 'exact') return n.toLocaleString('en-US');

    if (mode === 'compact') {
      if (n < 1000) return String(n);
      if (zh) {
        if (n < 10000) return n.toLocaleString('en-US');
        return trimNum(n / 10000) + '万';
      }
      if (n < 1000000) return trimNum(n / 1000) + 'K';
      if (n < 1000000000) return trimNum(n / 1000000) + 'M';
      return trimNum(n / 1000000000) + 'B';
    }

    // auto：跟随页面语言，风格与 X 原生一致
    if (zh) {
      if (n < 10000) return n.toLocaleString('en-US');
      const w = n / 10000;
      return (w >= 100 ? String(Math.round(w)) : trimNum(w)) + '万';
    }
    if (n < 1000) return String(n);
    if (n < 1000000) return trimNum(n / 1000) + 'K';
    if (n < 1000000000) return trimNum(n / 1000000) + 'M';
    return trimNum(n / 1000000000) + 'B';
  }

  function fullText(n) {
    const commas = n.toLocaleString('en-US');
    return isZh() ? commas + ' 次观看' : commas + ' views';
  }

  function parseShorthand(s) {
    const m = String(s).replace(/,/g, '').trim().match(/^([\d.]+)\s*([KMB万千亿]?)$/i);
    if (!m) return null;
    let n = parseFloat(m[1]);
    if (!Number.isFinite(n)) return null;
    const unit = m[2].toLowerCase();
    if (unit === 'k' || unit === '千') n *= 1e3;
    else if (unit === 'm') n *= 1e6;
    else if (unit === 'b') n *= 1e9;
    else if (unit === '万') n *= 1e4;
    else if (unit === '亿') n *= 1e8;
    return Math.round(n);
  }

  // ---------- DOM 定位 ----------

  // 判断元素是否为某条帖子（含操作栏）的容器
  function isTweetArticle(el) {
    if (!el || el.nodeType !== 1) return false;
    return !!(el.querySelector('[data-engagement-action="reply"], [data-testid="reply"], div[role="group"]'));
  }

  // 判断元素是否属于当前这条帖子（而不是嵌套在它里面的其他帖子，如详情页里的回复串）
  function isOwn(article, el) {
    if (!el) return false;
    const c = el.closest('article, [data-testid="tweet"]');
    return !c || c === article;
  }

  function getArticles() {
    const out = [];
    const seen = new Set();
    const nodes = document.querySelectorAll(ARTICLES_SEL);
    for (const el of nodes) {
      if (!isTweetArticle(el)) continue;
      if (seen.has(el)) continue;
      seen.add(el);
      out.push(el);
    }
    return out;
  }

  function getTweetId(article) {
    // 首选：时间链接（a > time，旧版界面）
    const timeEl = article.querySelector('a[href*="/status/"] time');
    if (timeEl) {
      const a = timeEl.closest('a');
      if (a && isOwn(article, a)) {
        const m = (a.getAttribute('href') || '').match(/\/status\/(\d+)/);
        if (m) return m[1];
      }
    }
    // 新版界面没有 <time>：取帖子自己的状态链接，排除 analytics / photo / video 等
    const links = article.querySelectorAll('a[href*="/status/"]');
    for (const a of links) {
      if (!isOwn(article, a)) continue;
      const href = a.getAttribute('href') || '';
      if (/\/(analytics|photo|video|media|likes|retweets|quotes)\b/.test(href)) continue;
      const m = href.match(/\/status\/(\d+)/);
      if (m) return m[1];
    }
    return null;
  }

  // 找到操作栏容器（role=group），必须是这条帖子自己的操作栏
  function getActionBar(article) {
    let anchor = null;
    const anchors = article.querySelectorAll(
      '[data-engagement-action="reply"], [data-testid="reply"], [data-engagement-action="like"], [data-testid="like"]'
    );
    for (const a of anchors) {
      if (isOwn(article, a)) {
        anchor = a;
        break;
      }
    }
    if (!anchor) {
      const buttons = article.querySelectorAll('button[role="button"], [role="button"]');
      for (const b of buttons) {
        if (!isOwn(article, b)) continue;
        const label = (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('data-testid') || '');
        if (/回复|reply|返信|답글/i.test(label)) {
          anchor = b;
          break;
        }
      }
    }
    if (anchor) {
      let el = anchor;
      while (el && el !== article) {
        if (el.getAttribute && el.getAttribute('role') === 'group') return el;
        el = el.parentElement;
      }
    }
    const groups = article.querySelectorAll('div[role="group"], [role="group"]');
    let firstOwn = null;
    for (const g of groups) {
      if (!isOwn(article, g)) continue;
      const label = g.getAttribute('aria-label') || '';
      if (/回复|reply|返信|답글|repl/i.test(label)) return g;
      if (!firstOwn) firstOwn = g;
    }
    return firstOwn;
  }

  // 从操作栏 aria-label 解析浏览量，例如：
  // “56574 条回复、80414 转帖、662701 次点赞、33230 次收藏、45759893 次观看”
  // “14 replies, 5 reposts, 12 likes, 1,234 views, 5 bookmarks”
  function parseAriaViews(group) {
    const label = group.getAttribute('aria-label') || '';
    if (!label) return null;
    const re =
      /([\d.,]+\s*[KMB万千亿]?)\s*(?:次查看|次观看|次浏览|查看|观看|浏览|views?|vues|visualizaciones|ansichten|impressioni|visualizações|просмотр|閲覧|回表示|조회)/i;
    const m = label.match(re);
    if (!m) return null;
    return parseShorthand(m[1]);
  }

  // 操作栏里 X 原生是否已经把浏览量数字显示出来了：
  // - 新版界面自带的“查看帖子分析”柱状图按钮（aria-label 如 “45760661 次观看. 查看帖子分析”）
  // - 本人帖子 / 详情页的 analytics 入口（a[href*="/analytics"]）
  // 只有它确实显示了数字才跳过；只显示图标没数字时不跳过，照样在 ♡ 右边插入浏览量
  function nativeViewsShown(group) {
    const cands = group.querySelectorAll('[aria-label], a[href*="/analytics"]');
    for (const el of cands) {
      if (el.closest('[data-xviews]')) continue;
      const label = el.getAttribute('aria-label') || '';
      const href = el.getAttribute('href') || '';
      const isViewsEntry =
        href.indexOf('/analytics') !== -1 ||
        /(次观看|次查看|次浏览|观看|浏览量|views?\b|analytics|查看帖子分析)/i.test(label);
      if (!isViewsEntry) continue;
      const txt = (el.textContent || '').trim();
      if (/\d/.test(txt)) return true;
    }
    return false;
  }

  function topChildOf(group, el) {
    let top = el;
    while (top && top.parentElement && top.parentElement !== group) top = top.parentElement;
    return top && top.parentElement === group ? top : null;
  }

  function createItem() {
    const item = document.createElement('div');
    item.setAttribute('data-xviews', '');
    item.className = 'xviews-item';
    item.innerHTML =
      '<span class="xviews-inner">' +
      '<svg class="xviews-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      iconInner(0) +
      '</svg>' +
      '<span class="xviews-num"></span>' +
      '<span class="xviews-eng"></span>' +
      '</span>';
    return item;
  }

  // 优先插在“喜欢 ♡”按钮之后（就是那一排图标里 ♡ 数字右边的位置），找不到时插在书签之前
  function insertItem(group, item) {
    const like = group.querySelector(
      '[data-engagement-action="like"], [data-engagement-action="unlike"], [data-testid="like"], [data-testid="unlike"]'
    );
    if (like) {
      const top = topChildOf(group, like);
      if (top) {
        if (top.nextSibling) group.insertBefore(item, top.nextSibling);
        else group.appendChild(item);
        return;
      }
    }
    const bookmark = group.querySelector('[data-engagement-action="bookmark"], [data-testid="bookmark"], [data-testid="removeBookmark"]');
    if (bookmark) {
      const top = topChildOf(group, bookmark);
      if (top) {
        group.insertBefore(item, top);
        return;
      }
    }
    group.appendChild(item);
  }

  // ---------- 渲染 ----------

  let renderedCount = 0;
  const countsMap = new Map(); // tweetId -> { replies, reposts, likes, bookmarks }

  function scan() {
    if (!settings.enabled) {
      renderedCount = 0;
      return;
    }

    let n = 0;
    const articles = getArticles();
    for (const article of articles) {
      const id = getTweetId(article);
      if (!id) continue;

      const group = getActionBar(article);
      if (!group) continue;

      // 如果 X 原生已经把浏览量数字显示出来（新版自带的浏览量按钮 / 本人帖子的 analytics 入口显示了数字），不重复插入
      if (nativeViewsShown(group)) {
        const own = group.querySelector(':scope > [data-xviews]');
        if (own) own.remove();
        continue;
      }

      let count = views.get(id);
      if (count === undefined) {
        const fromAria = parseAriaViews(group);
        if (fromAria !== null) {
          views.set(id, fromAria);
          count = fromAria;
        }
      }
      if (count === undefined) continue;

      // 各项互动数（回复 / 转帖 / 喜欢 / 收藏）只从 aria-label 解析一次
      if (!countsMap.has(id)) {
        const c = parseAriaCounts(group);
        if (c) countsMap.set(id, c);
      }

      let item = group.querySelector(':scope > [data-xviews]');
      if (!item) {
        item = createItem();
        insertItem(group, item);
      }

      const color = normColor(settings.color);
      const anim = normAnim(settings.anim);
      const tiered = settings.tiers !== false;
      const tierIdx = tierIndexOf(count);
      const tColor = tiered ? tierColorOf(tierIdx) : '';
      const showEng = !!settings.engagement;
      const engPct = showEng ? engagementOf(countsMap.get(id), count) : null;
      const engText = engPct === null ? '' : (isZh() ? '互动 ' : 'ER ') + formatPct(engPct);
      const sig =
        [
          count,
          settings.format || 'auto',
          isZh() ? 'zh' : 'en',
          color,
          anim,
          tiered ? 't' + normIconSet(settings.tierIconSet) + ':' + tierIdx + ':' + tColor : 'plain',
          showEng ? 'e:' + engText : 'e:off',
        ].join('|');
      if (item.dataset.sig !== sig) {
        item.dataset.sig = sig;
        item.style.color = color;
        item.dataset.anim = anim;
        item.dataset.tier = tiered ? String(tierIdx) : '';
        item.dataset.iconSet = tiered ? normIconSet(settings.tierIconSet) : '';
        const iconEl = item.querySelector('.xviews-icon');
        iconEl.innerHTML = iconInner(tierIdx);
        iconEl.style.color = tColor || '';
        item.querySelector('.xviews-num').textContent = formatCount(count);
        const engEl = item.querySelector('.xviews-eng');
        if (engEl) {
          engEl.textContent = engText;
          engEl.style.display = engText ? '' : 'none';
        }
        let tip = fullText(count);
        if (tiered) tip += ' · ' + tierName(tierIdx);
        if (engPct !== null) {
          tip += isZh()
            ? ' · 互动率 ' + formatPct(engPct) + '（回复+转帖+喜欢+收藏 ÷ 浏览）'
            : ' · Engagement ' + formatPct(engPct) + ' ((replies+reposts+likes+bookmarks) / views)';
        }
        item.setAttribute('title', tip);
        item.setAttribute('aria-label', tip);
      }
      n++;
    }
    renderedCount = n;
  }

  // 收集当前页所有已解析帖子的数据，供导出 CSV
  function collectRows() {
    const rows = [];
    const seen = new Set();
    for (const article of getArticles()) {
      const id = getTweetId(article);
      if (!id || seen.has(id)) continue;
      const group = getActionBar(article);
      if (!group) continue;
      let count = views.get(id);
      if (count === undefined) count = parseAriaViews(group);
      if (count === undefined || count === null) continue;
      // 找到这条帖子的状态链接
      let href = '';
      const links = article.querySelectorAll('a[href*="/status/"]');
      for (const a of links) {
        if (!isOwn(article, a)) continue;
        const h = a.getAttribute('href') || '';
        if (/\/(analytics|photo|video|media|likes|retweets|quotes)\b/.test(h)) continue;
        if (/\/status\/\d+/.test(h)) {
          href = h;
          break;
        }
      }
      const handleMatch = href.match(/^\/([A-Za-z0-9_]+)\/status\/\d+/);
      const counts = countsMap.get(id) || parseAriaCounts(group) || {};
      const er = engagementOf(counts, count);
      seen.add(id);
      rows.push({
        url: href ? location.origin + href : location.href,
        handle: handleMatch ? '@' + handleMatch[1] : '',
        views: count,
        replies: typeof counts.replies === 'number' ? counts.replies : '',
        reposts: typeof counts.reposts === 'number' ? counts.reposts : '',
        likes: typeof counts.likes === 'number' ? counts.likes : '',
        bookmarks: typeof counts.bookmarks === 'number' ? counts.bookmarks : '',
        er: er === null ? '' : Math.round(er * 10) / 10 + '%',
      });
    }
    return rows;
  }

  let scanTimer = null;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      scan();
    }, 120);
  }

  // ---------- 接收主世界数据 ----------

  const pendingDiag = new Map(); // reqId -> resolve
  let diagSeq = 0;

  window.addEventListener('message', (ev) => {
    if (ev.source !== window) return;
    const d = ev.data;
    if (!d || d.source !== SOURCE || d.dir !== 'to-content') return;

    if (d.type === 'views' || d.type === 'snapshot') {
      if (!d.data || typeof d.data !== 'object') return;
      let changed = false;
      for (const k in d.data) {
        if (!Object.prototype.hasOwnProperty.call(d.data, k)) continue;
        const v = d.data[k];
        if (typeof v === 'number' && views.get(k) !== v) {
          views.set(k, v);
          changed = true;
        }
      }
      if (changed) scheduleScan();
    } else if (d.type === 'diag-response') {
      const cb = pendingDiag.get(d.reqId);
      if (cb) {
        pendingDiag.delete(d.reqId);
        cb(d.data);
      }
    }
  });

  function requestMainDiag(timeoutMs) {
    return new Promise((resolve) => {
      const reqId = 'd' + ++diagSeq;
      let done = false;
      const finish = (v) => {
        if (done) return;
        done = true;
        pendingDiag.delete(reqId);
        resolve(v);
      };
      pendingDiag.set(reqId, finish);
      try {
        window.postMessage({ source: SOURCE, dir: 'to-main', type: 'diag-request', reqId }, '*');
      } catch (_) {
        finish(null);
        return;
      }
      setTimeout(() => finish(null), timeoutMs || 500);
    });
  }

  // 请求一次快照，拿到内容脚本启动前已捕获的数据
  try {
    window.postMessage({ source: SOURCE, dir: 'to-main', type: 'snapshot-request' }, '*');
  } catch (_) {
    /* 忽略 */
  }

  // ---------- 弹窗诊断 ----------

  try {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!msg) return;
      if (msg.type === 'xviews-diag') {
        requestMainDiag(600).then((main) => {
          sendResponse({
            ok: true,
            enabled: settings.enabled,
            captured: views.size,
            rendered: renderedCount,
            articles: getArticles().length,
            main: main || null,
          });
        });
        return true; // 异步回复
      }
      if (msg.type === 'xviews-export') {
        try {
          sendResponse({ ok: true, rows: collectRows() });
        } catch (_) {
          sendResponse({ ok: false, rows: [] });
        }
        return;
      }
    });
  } catch (_) {
    /* 忽略 */
  }

  // ---------- 设置 ----------

  function applySettings(next) {
    Object.assign(settings, next);

    if (!settings.enabled) {
      document.querySelectorAll('[data-xviews]').forEach((el) => el.remove());
      renderedCount = 0;
      return;
    }
    // 格式或语言变化时清掉签名强制重绘
    document.querySelectorAll('[data-xviews]').forEach((el) => {
      delete el.dataset.sig;
    });
    scheduleScan();
  }

  try {
    chrome.storage.sync.get(DEFAULTS, (v) => {
      Object.assign(settings, v);
      scheduleScan();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      const next = {};
      let has = false;
      for (const k in changes) {
        if (k in DEFAULTS) {
          next[k] = changes[k].newValue;
          has = true;
        }
      }
      if (has) applySettings(Object.assign({}, settings, next));
    });
  } catch (_) {
    scheduleScan();
  }

  // ---------- 监听 DOM 变化（SPA 切页、滚动加载、虚拟列表复用都会触发） ----------

  const mo = new MutationObserver(() => scheduleScan());

  function startObserver() {
    if (!document.documentElement) {
      setTimeout(startObserver, 20);
      return;
    }
    mo.observe(document.documentElement, { childList: true, subtree: true });
    scheduleScan();
  }
  startObserver();

  try {
    console.info('[x-views] content script ready');
  } catch (_) {
    /* 忽略 */
  }
})();