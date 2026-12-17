// X 浏览量直显 —— 高级设置页
(() => {
  'use strict';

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
  // 主色调色板：24 个精选色，按色相分行（蓝青 / 紫粉红 / 橙黄绿灰）
  const PALETTE = [
    '#1d9bf0', '#38bdf8', '#22d3ee', '#2dd4bf', '#14b8a6', '#0ea5e9', '#3b82f6', '#6366f1',
    '#8b5cf6', '#a855f7', '#c084fc', '#d946ef', '#f472b6', '#f91880', '#fb7185', '#ff2e1a',
    '#ff7a00', '#fb923c', '#f59e0b', '#ffd400', '#facc15', '#a3e635', '#00ba7c', '#94a3b8',
  ];

  // 与 content.js 保持一致的分级图标（3 套模板：signal 信号柱 / star 星芒 / badge 徽章）
  const FLAME_ICON =
    '<path d="M12.4 2.3c.5 2.7 2.2 4.6 3.7 6.2 1.7 1.8 3.1 3.7 3.1 6.2A7.2 7.2 0 0 1 12 21.9a7.2 7.2 0 0 1-7.2-7.2c0-2.4 1.2-4.4 2.8-5.9.4 1.5 1.2 2.5 2.3 3-.7-3.4.1-6.9 1.5-9.5z"></path>' +
    '<path fill="#ffc531" d="M12 20a3.2 3.2 0 0 0 3.3-3.3c0-1.7-1.2-2.8-2-4.2-.9 1-2.6 1.5-3.4 2.8-.4.7-.6 1.4-.6 2A3.2 3.2 0 0 0 12 20z"></path>';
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
    signal: [
      '<rect x="8.5" y="10.5" width="7" height="10.5" rx="1.8"></rect>',
      '<rect x="5" y="12.5" width="6" height="8.5" rx="1.6"></rect><rect x="13" y="6.5" width="6" height="14.5" rx="1.6"></rect>',
      '<rect x="3.5" y="13" width="4.6" height="8" rx="1.3"></rect><rect x="9.7" y="8.6" width="4.6" height="12.4" rx="1.3"></rect><rect x="15.9" y="3.8" width="4.6" height="17.2" rx="1.3"></rect>',
      '<path d="M3.5 16.8 9.2 11.2l4 3.6 6.6-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path><path d="M14.8 7.4h5.6V13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"></path>',
      FLAME_ICON,
    ],
    star: [
      STAR_PATH,
      starAt(6.5, 12, 0.62) + starAt(17.5, 12, 0.62),
      starAt(4.9, 12, 0.48) + starAt(12, 12, 0.48) + starAt(19.1, 12, 0.48),
      '<path d="M12 2c.7 5.6 4.4 9.3 10 10-5.6.7-9.3 4.4-10 10-.7-5.6-4.4-9.3-10-10 5.6-.7 9.3-4.4 10-10z"></path><circle cx="19.6" cy="4.6" r="1.5"></circle>',
      '<g transform="translate(8.84 1.24) scale(0.58)"><path d="' +
        STAR_PATH +
        '"></path></g><path d="M2.6 14.6 8.8 12.2M3.4 19.6 10.2 16.8M8.6 21.4 12.4 19.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>',
    ],
    badge: [
      '<circle cx="12" cy="12" r="3.4"></circle>',
      '<circle cx="12" cy="12" r="6.4" fill="none" stroke="currentColor" stroke-width="2.4"></circle>',
      '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"></circle><circle cx="12" cy="12" r="4.2"></circle>',
      '<path d="M7.4 3.2h9.2l4.8 6.4L12 21.4 2.6 9.6z"></path><path d="M2.6 9.6h18.8M9.2 9.6 12 21.4l2.8-11.8M7.4 3.2l1.8 6.4M16.6 3.2l-1.8 6.4" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.1" stroke-linejoin="round"></path>',
      '<path d="M3 8.6 7.4 12 12 4.4 16.6 12 21 8.6l-1.7 10.2H4.7z"></path><rect x="4.7" y="19.6" width="14.6" height="2.1" rx="1.05"></rect><circle cx="3" cy="7.2" r="1.5"></circle><circle cx="12" cy="3.8" r="1.7"></circle><circle cx="21" cy="7.2" r="1.5"></circle>',
    ],
    devil: [
      '<circle cx="12" cy="14.8" r="4.4"></circle><path d="M8.9 11.5 8.1 6.8l3.4 2.7zM15.1 11.5l.8-4.7-3.4 2.7z"></path>',
      '<circle cx="12" cy="14.2" r="6.4" fill="none" stroke="currentColor" stroke-width="2.2"></circle><path d="M7.6 10.2 6.4 4.8l4.4 2.9zM16.4 10.2l1.2-5.4-4.4 2.9z"></path><circle cx="9.7" cy="13.8" r="1.35"></circle><circle cx="14.3" cy="13.8" r="1.35"></circle>',
      '<circle cx="12" cy="14" r="7" fill="none" stroke="currentColor" stroke-width="2.2"></circle><path d="M7 9.6 5.6 4l4.8 3.1zM17 9.6l1.4-5.6-4.8 3.1z"></path><circle cx="9.5" cy="13.2" r="1.45"></circle><circle cx="14.5" cy="13.2" r="1.45"></circle><path d="M8.6 16.8c1.7 1.9 5.1 1.9 6.8 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"></path>',
      '<path d="M12 3.4v17.2" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"></path><path d="M6 4v4.6c0 2.9 2.6 4.8 6 4.8s6-1.9 6-4.8V4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"></path><path d="M12 2.6l1.6 3h-3.2z"></path>',
      '<path d="M6.6 9.4 4.8 2.6l5.2 3.5zM17.4 9.4l1.8-6.8-5.2 3.5z"></path><path fill-rule="evenodd" d="M12 4.2c-4.7 0-8.2 3.4-8.2 7.7 0 4.8 3.6 8.3 8.2 8.3s8.2-3.5 8.2-8.3c0-4.3-3.5-7.7-8.2-7.7zM9.3 12.1a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM14.7 12.1a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM8.3 16.1c1.3 2.1 6.1 2.1 7.4 0-.3 2.3-1.9 3.6-3.7 3.6s-3.4-1.3-3.7-3.6z"></path>',
    ],
    // 数字小人：5 档分别站立 / 挥手 / 蹦迪 / 侧踢 / 狂欢，动画由 content.css 驱动
    dancer: [
      '<circle cx="12" cy="5.2" r="2.6"></circle><path d="M12 7.8v6.4M12 9.6 8.6 12.4M12 9.6l3.4 2.8M12 14.2 9 20M12 14.2l3 5.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      '<circle cx="12" cy="5.2" r="2.6"></circle><path d="M12 7.8v6.2M12 9.8 8.4 13M12 9.8l4.2-3.8M12 14 9.4 20M12 14l3 5.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      '<circle cx="12" cy="4.8" r="2.6"></circle><path d="M12 7.4v5.6M12 9.2 7.6 5.6M12 9.2l4.4-3.6M12 13l-2.8 6.6M12 13l3.8 1.8-.8 4.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      '<circle cx="12" cy="4.8" r="2.6"></circle><path d="M12 7.4v5.6M12 9.4 6.6 8.6M12 9.4l5.2-3.4M12 13l-2.6 6.6M12 13l6.4-1.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path>',
      '<circle cx="12" cy="4.9" r="2.6"></circle><path d="M12 7.5v5.2M12 9 6.8 4.4M12 9l5.2-4.6M12 12.7 6.8 19.4M12 12.7l5.2 6.7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"></path><circle cx="3.8" cy="8.6" r="1"></circle><circle cx="20.2" cy="8.6" r="1"></circle><circle cx="12" cy="21.4" r=".9"></circle>',
    ],
  };
  const ICON_SET_KEYS = ['signal', 'star', 'badge', 'devil', 'dancer'];
  function normIconSet(s) {
    return ICON_SET_KEYS.indexOf(s) !== -1 ? s : 'signal';
  }

  function uiLang() {
    try {
      return (chrome.i18n.getUILanguage() || navigator.language || 'zh').toLowerCase();
    } catch (e) {
      return 'zh';
    }
  }
  const ZH = uiLang().indexOf('zh') === 0;

  const L = ZH
    ? {
        docTitle: 'X Views Badge · 高级设置',
        title: 'X 浏览量直显 · 高级设置',
        sub: '自定义分级阈值与配色、动效、互动率，以及导出当前页数据。所有修改即时保存，无需点确认。',
        previewTitle: '实时预览',
        previewDesc: '五档图标按你当前的阈值、配色与动效实时呈现（示例数字随阈值自动生成）。',
        previewPill: '自动保存',
        tierNames: ['普通', '起量', '热门', '飙升', '爆款'],
        tierEn: ['Normal', 'Rising', 'Hot', 'Trending', 'Viral'],
        lookTitle: '外观与动效',
        lookDesc: '主色作用于浏览数字以及未单独指定颜色的档位图标。',
        mainColor: '浏览数主色',
        mainColorDesc: '弹窗里的预设色与自定义取色器与此同步',
        mainColorCustom: '自定义取色',
        animName: '数字动效',
        animDesc: '爆款火焰始终燃烧跳动，不受此项影响',
        anims: { bounce: '跳跃', pulse: '闪烁', pop: '弹入', none: '关闭' },
        engName: '显示互动率',
        engDesc: '在浏览量后追加互动率 =（回复 + 转帖 + 喜欢 + 收藏）÷ 浏览量，悬停可看明细',
        tierTitle: '分级图标与阈值',
        tierDesc: '阈值按原始浏览量整数判断，必须严格递增；关闭开关即恢复单一柱状图。',
        tplLabel: '图标模板',
        tplDesc: '5 套风格任选其一，爆款图标各不相同且统一红色跳动；数字小人各档跳不同的舞',
        templates: {
          signal: { name: '信号柱', desc: '单柱 → 双柱 → 三柱 → 上升箭头 → 火焰' },
          star: { name: '星芒', desc: '一星 → 二星 → 三星 → 四角星芒 → 流星' },
          badge: { name: '徽章', desc: '圆点 → 圆环 → 双环 → 钻石 → 王冠' },
          devil: { name: '小恶魔', desc: '小角头 → 圆脸双角 → 坏笑脸 → 三叉戟 → 恶魔头' },
          dancer: { name: '数字小人', desc: '站立 → 挥手 → 蹦迪 → 侧踢 → 狂欢' },
        },
        thStart: '≥ 起点',
        thUnit: '起',
        followMain: '跟随主色',
        resetBtn: '恢复默认阈值与配色',
        saved: '已保存',
        invalid: '阈值需为整数且逐档递增，暂未保存',
        dataTitle: '数据导出',
        dataDesc: '把当前激活标签页里已解析到的帖子导出为 CSV（链接、作者、浏览量、回复、转帖、喜欢、收藏、互动率），可用 Excel 直接打开。',
        btnExport: '导出当前页 CSV',
        exporting: '正在导出…',
        exportEmpty: '当前标签页不是 X 页面，或页面里还没有可导出的浏览量数据',
        exportDone: '已导出 $1 条，请查看浏览器下载',
        foot: 'X Views Badge v2.5.0 · 设置即时生效 · 作者 X：',
      }
    : {
        docTitle: 'X Views Badge · Settings',
        title: 'X Views Badge · Settings',
        sub: 'Customize tier thresholds and colors, animation, engagement rate and CSV export. Every change is saved instantly.',
        previewTitle: 'Live preview',
        previewDesc: 'The five tier icons react to your thresholds, colors and animation in real time (sample numbers follow your thresholds).',
        previewPill: 'Auto-saved',
        tierNames: ['Normal', 'Rising', 'Hot', 'Trending', 'Viral'],
        tierEn: ['普通', '起量', '热门', '飙升', '爆款'],
        lookTitle: 'Look & motion',
        lookDesc: 'The main color applies to the count and to any tier that does not set its own color.',
        mainColor: 'Count color',
        mainColorDesc: 'Synced with the presets and picker in the popup',
        mainColorCustom: 'Custom',
        animName: 'Count animation',
        animDesc: 'The viral flame always burns and bounces regardless of this setting',
        anims: { bounce: 'Bounce', pulse: 'Pulse', pop: 'Pop in', none: 'Off' },
        engName: 'Show engagement rate',
        engDesc: 'Appends engagement rate = (replies + reposts + likes + bookmarks) ÷ views; hover for details',
        tierTitle: 'Tier icons & thresholds',
        tierDesc: 'Thresholds are checked against the raw view count and must strictly increase; turn off to restore the single bar icon.',
        tplLabel: 'Icon template',
        tplDesc: 'Pick one of five styles — each has its own viral icon, always red and bouncing; the little figures dance differently per tier',
        templates: {
          signal: { name: 'Signal bars', desc: '1 bar → 2 bars → 3 bars → rising arrow → flame' },
          star: { name: 'Stars', desc: '1 star → 2 stars → 3 stars → sparkle → meteor' },
          badge: { name: 'Badge', desc: 'Dot → ring → double ring → diamond → crown' },
          devil: { name: 'Little devil', desc: 'Horned dot → horned face → grin → trident → devil' },
          dancer: { name: 'Dancing figures', desc: 'Stand → wave → bounce → kick → party' },
        },
        thStart: '≥ start',
        thUnit: 'views',
        followMain: 'Follow main',
        resetBtn: 'Reset thresholds & colors',
        saved: 'Saved',
        invalid: 'Thresholds must be integers and strictly increasing — not saved yet',
        dataTitle: 'Data export',
        dataDesc: 'Export parsed posts from the active tab as CSV (URL, author, views, replies, reposts, likes, bookmarks, engagement), ready for Excel.',
        btnExport: 'Export page CSV',
        exporting: 'Exporting…',
        exportEmpty: 'The active tab is not an X page, or has no parsed view data yet',
        exportDone: 'Exported $1 rows — check your downloads',
        foot: 'X Views Badge v2.5.0 · Settings apply instantly · Author on X: ',
      };

  const state = JSON.parse(JSON.stringify(DEFAULTS));
  let tierRowsBuilt = false;

  const $ = (id) => document.getElementById(id);
  const el = {
    title: $('tTitle'),
    sub: $('tSub'),
    previewTitle: $('tPreviewTitle'),
    previewDesc: $('tPreviewDesc'),
    previewPill: $('tPreviewPill'),
    previewStage: $('previewStage'),
    lookTitle: $('tLookTitle'),
    lookDesc: $('tLookDesc'),
    mainColor: $('tMainColor'),
    mainColorDesc: $('tMainColorDesc'),
    swatches: $('swatches'),
    animName: $('tAnimName'),
    animDesc: $('tAnimDesc'),
    optAnim: $('optAnim'),
    optAnimBounce: $('optAnimBounce'),
    optAnimPulse: $('optAnimPulse'),
    optAnimPop: $('optAnimPop'),
    optAnimNone: $('optAnimNone'),
    engName: $('tEngName'),
    engDesc: $('tEngDesc'),
    optEng: $('optEng'),
    tplLabel: $('tplLabel'),
    tplDesc: $('tplDesc'),
    templateGrid: $('templateGrid'),
    tierTitle: $('tTierTitle'),
    tierDesc: $('tTierDesc'),
    optTiers: $('optTiers'),
    tierList: $('tierList'),
    tierStatus: $('tierStatus'),
    btnResetTiers: $('btnResetTiers'),
    dataTitle: $('tDataTitle'),
    dataDesc: $('tDataDesc'),
    btnExport: $('btnExport'),
    exportStatus: $('exportStatus'),
    foot: $('tFoot'),
  };

  function normColor(c) {
    return /^#[0-9a-f]{6}$/i.test(String(c || '')) ? String(c) : DEFAULT_COLOR;
  }

  function normThresholds(arr) {
    if (Array.isArray(arr) && arr.length === 4) {
      const nums = arr.map((v) => Math.floor(Number(v)));
      let ok = nums.every((n) => Number.isFinite(n) && n >= 1);
      for (let i = 1; ok && i < 4; i++) if (nums[i] <= nums[i - 1]) ok = false;
      if (ok) return nums;
    }
    return DEFAULT_THRESHOLDS.slice();
  }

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

  function normalize(v) {
    return {
      enabled: v.enabled !== false,
      format: v.format || 'auto',
      color: normColor(v.color),
      anim: ANIMS.indexOf(v.anim) !== -1 ? v.anim : 'bounce',
      tiers: v.tiers !== false,
      thresholds: normThresholds(v.thresholds),
      tierColors: normTierColors(v.tierColors),
      engagement: !!v.engagement,
      tierIconSet: normIconSet(v.tierIconSet),
    };
  }

  function save(patch) {
    Object.assign(state, patch);
    try {
      chrome.storage.sync.set(patch);
    } catch (e) {
      /* 忽略 */
    }
  }

  function fmtInt(n) {
    return Number(n).toLocaleString('en-US');
  }

  // 预览数字格式（与 content.js 的缩写风格一致）
  function formatSample(n) {
    if (ZH) {
      if (n < 10000) return fmtInt(n);
      const w = n / 10000;
      return (w >= 100 ? String(Math.round(w)) : (Math.round(w * 10) / 10).toString().replace(/\.0$/, '')) + '万';
    }
    if (n < 1000) return String(n);
    if (n < 1000000) return (Math.round((n / 1000) * 10) / 10).toString().replace(/\.0$/, '') + 'K';
    if (n < 1000000000) return (Math.round((n / 1000000) * 10) / 10).toString().replace(/\.0$/, '') + 'M';
    return (Math.round((n / 1000000000) * 10) / 10).toString().replace(/\.0$/, '') + 'B';
  }

  function tierSamples() {
    const th = state.thresholds;
    return [Math.max(0, Math.floor(th[0] / 2)), th[0], th[1], th[2], th[3]];
  }

  function rangeText(i) {
    const th = state.thresholds;
    if (i === 0) return '< ' + fmtInt(th[0]);
    if (i === 4) return '≥ ' + fmtInt(th[3]);
    return fmtInt(th[i - 1]) + ' – ' + fmtInt(th[i] - 1);
  }

  function tierEffectiveColor(i) {
    const c = state.tierColors[i];
    if (i === 4) return c || DEFAULT_TIER_COLORS[4];
    return c || state.color;
  }

  // ---------- 文案填充 ----------
  function applyText() {
    document.title = L.docTitle;
    el.title.textContent = L.title;
    el.sub.textContent = L.sub;
    el.previewTitle.textContent = L.previewTitle;
    el.previewDesc.textContent = L.previewDesc;
    el.previewPill.textContent = L.previewPill;
    el.lookTitle.textContent = L.lookTitle;
    el.lookDesc.textContent = L.lookDesc;
    el.mainColor.textContent = L.mainColor;
    el.mainColorDesc.textContent = L.mainColorDesc;
    el.animName.textContent = L.animName;
    el.animDesc.textContent = L.animDesc;
    el.optAnimBounce.textContent = L.anims.bounce;
    el.optAnimPulse.textContent = L.anims.pulse;
    el.optAnimPop.textContent = L.anims.pop;
    el.optAnimNone.textContent = L.anims.none;
    el.engName.textContent = L.engName;
    el.engDesc.textContent = L.engDesc;
    el.tierTitle.textContent = L.tierTitle;
    el.tierDesc.textContent = L.tierDesc;
    el.tplLabel.textContent = L.tplLabel;
    el.tplDesc.textContent = L.tplDesc;
    el.btnResetTiers.textContent = L.resetBtn;
    el.dataTitle.textContent = L.dataTitle;
    el.dataDesc.textContent = L.dataDesc;
    el.btnExport.textContent = L.btnExport;
    el.foot.innerHTML = '';
    el.foot.appendChild(document.createTextNode(L.foot));
    const a = document.createElement('a');
    a.href = 'https://x.com/gpsma2025';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = '@gpsma2025';
    el.foot.appendChild(a);
  }

  // ---------- 主色色点 ----------
  function buildSwatches() {
    el.swatches.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'palette-grid';
    PALETTE.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = c;
      b.dataset.color = c;
      b.title = c;
      b.setAttribute('aria-label', c);
      b.addEventListener('click', () => {
        state.color = c;
        save({ color: c });
        renderAll();
      });
      grid.appendChild(b);
    });
    el.swatches.appendChild(grid);

    const custom = document.createElement('div');
    custom.className = 'color-custom';
    const lbl = document.createElement('span');
    lbl.textContent = L.mainColorCustom;
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.id = 'optColor';
    picker.value = state.color;
    picker.title = state.color;
    picker.addEventListener('input', () => {
      state.color = normColor(picker.value);
      save({ color: state.color });
      renderAll();
    });
    custom.appendChild(lbl);
    custom.appendChild(picker);
    el.swatches.appendChild(custom);
  }

  function syncSwatches() {
    Array.from(el.swatches.querySelectorAll('.swatch')).forEach((b) => {
      b.classList.toggle('active', b.dataset.color.toLowerCase() === state.color.toLowerCase());
    });
    const picker = $('optColor');
    if (picker && document.activeElement !== picker) picker.value = state.color;
  }

  // ---------- 图标模板选择 ----------
  function buildTemplates() {
    el.templateGrid.innerHTML = '';
    ICON_SET_KEYS.forEach((key) => {
      const t = L.templates[key];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tpl-card';
      btn.dataset.set = key;
      btn.setAttribute('aria-pressed', 'false');
      const icons = document.createElement('div');
      icons.className = 'tpl-icons';
      for (let i = 0; i < 5; i++) {
        const sp = document.createElement('span');
        sp.className = 'tpl-ico';
        sp.dataset.tier = String(i);
        sp.dataset.iconSet = key;
        sp.innerHTML = buildIconSvg(i, key);
        icons.appendChild(sp);
      }
      const nm = document.createElement('div');
      nm.className = 'tpl-name';
      nm.textContent = t.name;
      const ds = document.createElement('div');
      ds.className = 'tpl-desc';
      ds.textContent = t.desc;
      btn.appendChild(icons);
      btn.appendChild(nm);
      btn.appendChild(ds);
      btn.addEventListener('click', () => {
        if (!state.tiers) return;
        state.tierIconSet = key;
        save({ tierIconSet: key });
        renderAll();
      });
      el.templateGrid.appendChild(btn);
    });
  }

  function syncTemplates() {
    el.templateGrid.classList.toggle('disabled', !state.tiers);
    Array.from(el.templateGrid.querySelectorAll('.tpl-card')).forEach((card) => {
      const active = card.dataset.set === state.tierIconSet;
      card.classList.toggle('active', active);
      card.setAttribute('aria-pressed', active ? 'true' : 'false');
      Array.from(card.querySelectorAll('.tpl-ico')).forEach((sp, i) => {
        sp.style.color = tierEffectiveColor(i);
      });
    });
  }

  // ---------- 实时预览 ----------
  function buildIconSvg(i, setKey) {
    const set = ICON_SETS[setKey || state.tierIconSet] || ICON_SETS.signal;
    return (
      '<svg class="xviews-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + set[i] + '</svg>'
    );
  }

  function renderPreview() {
    el.previewStage.innerHTML = '';
    if (!state.tiers) {
      const empty = document.createElement('div');
      empty.className = 'pv-empty';
      empty.textContent = ZH ? '分级图标已关闭，页面将显示单一柱状图' : 'Tier icons are off — a single bar icon will be shown';
      el.previewStage.appendChild(empty);
      return;
    }
    const samples = tierSamples();
    for (let i = 0; i < 5; i++) {
      const tile = document.createElement('div');
      tile.className = 'pv-tile';
      const row = document.createElement('div');
      row.className = 'pv-row';
      const item = document.createElement('div');
      item.setAttribute('data-xviews', '');
      item.className = 'xviews-item';
      item.dataset.anim = state.anim;
      item.dataset.tier = String(i);
      item.dataset.iconSet = state.tierIconSet;
      item.style.color = state.color;

      const inner = document.createElement('span');
      inner.className = 'xviews-inner';
      inner.innerHTML = buildIconSvg(i);
      const svg = inner.querySelector('.xviews-icon');
      const tc = tierEffectiveColor(i);
      if (tc && tc.toLowerCase() !== state.color.toLowerCase()) svg.style.color = tc;
      else svg.style.color = '';

      const num = document.createElement('span');
      num.className = 'xviews-num';
      num.textContent = formatSample(samples[i]);
      inner.appendChild(num);

      if (state.engagement) {
        const eng = document.createElement('span');
        eng.className = 'xviews-eng';
        eng.textContent = (ZH ? '互动 ' : 'ER ') + '4.2%';
        inner.appendChild(eng);
      }
      item.appendChild(inner);
      row.appendChild(item);
      tile.appendChild(row);

      const label = document.createElement('div');
      label.className = 'pv-label';
      label.textContent = L.tierNames[i];
      tile.appendChild(label);
      el.previewStage.appendChild(tile);
    }
  }

  // ---------- 分级列表 ----------
  function buildTierRows() {
    el.tierList.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const row = document.createElement('div');
      row.className = 'tier-row';
      row.dataset.i = String(i);

      const ico = document.createElement('div');
      ico.className = 'tier-ico';
      ico.innerHTML =
        '<div data-xviews class="xviews-item" data-tier="' + i + '"><span class="xviews-inner">' + buildIconSvg(i) + '<span class="xviews-num"></span></span></div>';
      row.appendChild(ico);

      const name = document.createElement('div');
      name.className = 'tier-name';
      name.innerHTML = '<span class="tn-main"></span><small class="tn-range"></small>';
      row.appendChild(name);

      const th = document.createElement('div');
      th.className = 'tier-th';
      if (i === 0) {
        th.innerHTML = '<span class="unit tn-range"></span>';
      } else {
        const lbl = document.createElement('span');
        lbl.textContent = L.thStart;
        const inp = document.createElement('input');
        inp.type = 'number';
        inp.min = '1';
        inp.step = '1';
        inp.className = 'num-input';
        inp.id = 'th' + i;
        inp.addEventListener('input', onThresholdInput);
        const unit = document.createElement('span');
        unit.className = 'unit';
        unit.textContent = L.thUnit;
        th.appendChild(lbl);
        th.appendChild(inp);
        th.appendChild(unit);
      }
      row.appendChild(th);

      const col = document.createElement('div');
      col.className = 'tier-color';
      if (i < 4) {
        const fl = document.createElement('label');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.id = 'follow' + i;
        const span = document.createElement('span');
        span.textContent = L.followMain;
        fl.appendChild(cb);
        fl.appendChild(span);
        col.appendChild(fl);
        cb.addEventListener('change', () => {
          state.tierColors[i] = cb.checked ? '' : (state.tierColors[i] || state.color);
          save({ tierColors: state.tierColors.slice() });
          syncTierRows();
          renderPreview();
        });
      }
      const cp = document.createElement('input');
      cp.type = 'color';
      cp.id = 'tc' + i;
      cp.addEventListener('input', () => {
        state.tierColors[i] = cp.value;
        save({ tierColors: state.tierColors.slice() });
        renderPreview();
        syncTierRows();
      });
      col.appendChild(cp);
      row.appendChild(col);

      el.tierList.appendChild(row);
    }
    tierRowsBuilt = true;
  }

  function onThresholdInput() {
    const vals = [];
    let allFilled = true;
    for (let i = 1; i < 5; i++) {
      const inp = $('th' + i);
      const v = inp ? inp.value.trim() : '';
      if (v === '' || !/^\d+$/.test(v)) {
        allFilled = false;
        break;
      }
      vals.push(Number(v));
    }
    let ok = allFilled;
    for (let i = 1; ok && i < vals.length; i++) if (vals[i] <= vals[i - 1]) ok = false;
    if (!ok) {
      for (let i = 1; i < 5; i++) {
        const inp = $('th' + i);
        if (inp) inp.classList.add('invalid');
      }
      el.tierStatus.className = 'status err';
      el.tierStatus.textContent = L.invalid;
      return;
    }
    for (let i = 1; i < 5; i++) {
      const inp = $('th' + i);
      if (inp) inp.classList.remove('invalid');
    }
    state.thresholds = vals;
    save({ thresholds: vals.slice() });
    el.tierStatus.className = 'status ok';
    el.tierStatus.textContent = L.saved;
    syncTierRows(true);
    renderPreview();
  }

  function syncTierRows(skipInputs) {
    if (!tierRowsBuilt) return;
    for (let i = 0; i < 5; i++) {
      const row = el.tierList.querySelector('.tier-row[data-i="' + i + '"]');
      if (!row) continue;
      const main = row.querySelector('.tn-main');
      const range = row.querySelector('.tn-range');
      if (main) main.textContent = L.tierNames[i];
      if (range) range.textContent = rangeText(i);
      const icoItem = row.querySelector('.tier-ico .xviews-item');
      if (icoItem) {
        icoItem.dataset.anim = state.anim;
        icoItem.dataset.iconSet = state.tierIconSet;
        icoItem.style.color = state.color;
        const svg = icoItem.querySelector('.xviews-icon');
        if (svg) {
          const want = buildIconSvg(i);
          if (svg.outerHTML !== want) svg.outerHTML = want;
          const svgNow = icoItem.querySelector('.xviews-icon');
          const tc = tierEffectiveColor(i);
          if (svgNow) svgNow.style.color = tc.toLowerCase() !== state.color.toLowerCase() ? tc : '';
        }
      }
      const inp = $('th' + i);
      if (i >= 1 && inp && !skipInputs && document.activeElement !== inp) inp.value = String(state.thresholds[i - 1]);
      if (i >= 1 && inp && skipInputs) inp.value = String(state.thresholds[i - 1]);
      const cp = $('tc' + i);
      const follow = $('follow' + i);
      if (cp) {
        const c = state.tierColors[i] || (i === 4 ? DEFAULT_TIER_COLORS[4] : state.color);
        if (document.activeElement !== cp) cp.value = c;
        cp.disabled = i < 4 && state.tierColors[i] === '';
      }
      if (follow) follow.checked = state.tierColors[i] === '';
    }
    el.tierList.classList.toggle('disabled', !state.tiers);
  }

  function renderAll() {
    el.optAnim.value = state.anim;
    el.optEng.checked = state.engagement;
    el.optTiers.checked = state.tiers;
    syncSwatches();
    syncTemplates();
    syncTierRows();
    renderPreview();
  }

  // ---------- 事件 ----------
  el.optAnim.addEventListener('change', () => {
    state.anim = ANIMS.indexOf(el.optAnim.value) !== -1 ? el.optAnim.value : 'bounce';
    save({ anim: state.anim });
    renderAll();
  });

  el.optEng.addEventListener('change', () => {
    state.engagement = el.optEng.checked;
    save({ engagement: state.engagement });
    renderPreview();
  });

  el.optTiers.addEventListener('change', () => {
    state.tiers = el.optTiers.checked;
    save({ tiers: state.tiers });
    renderAll();
  });

  el.btnResetTiers.addEventListener('click', () => {
    state.thresholds = DEFAULT_THRESHOLDS.slice();
    state.tierColors = DEFAULT_TIER_COLORS.slice();
    save({ thresholds: state.thresholds.slice(), tierColors: state.tierColors.slice() });
    el.tierStatus.className = 'status ok';
    el.tierStatus.textContent = L.saved;
    syncTierRows(true);
    renderPreview();
  });

  // ---------- CSV 导出 ----------
  function csvCell(v) {
    const s = String(v === undefined || v === null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function rowsToCsv(rows) {
    const header = ZH
      ? ['链接', '作者', '浏览量', '回复', '转帖', '喜欢', '收藏', '互动率']
      : ['URL', 'Author', 'Views', 'Replies', 'Reposts', 'Likes', 'Bookmarks', 'Engagement'];
    const lines = [header.map(csvCell).join(',')];
    for (const r of rows) {
      lines.push([r.url, r.handle, r.views, r.replies, r.reposts, r.likes, r.bookmarks, r.er].map(csvCell).join(','));
    }
    return '\ufeff' + lines.join('\r\n') + '\r\n';
  }

  function downloadCsv(rows) {
    const blob = new Blob([rowsToCsv(rows)], { type: 'text/csv;charset=utf-8' });
    const now = new Date();
    const p = (n) => String(n).padStart(2, '0');
    const name =
      'x-views-' + now.getFullYear() + p(now.getMonth() + 1) + p(now.getDate()) + '-' + p(now.getHours()) + p(now.getMinutes()) + '.csv';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1500);
  }

  el.btnExport.addEventListener('click', async () => {
    el.exportStatus.className = 'status';
    el.exportStatus.textContent = L.exporting;
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) {
        el.exportStatus.className = 'status err';
        el.exportStatus.textContent = L.exportEmpty;
        return;
      }
      const res = await chrome.tabs.sendMessage(tab.id, { type: 'xviews-export' });
      const rows = (res && res.rows) || [];
      if (!rows.length) {
        el.exportStatus.className = 'status err';
        el.exportStatus.textContent = L.exportEmpty;
        return;
      }
      downloadCsv(rows);
      el.exportStatus.className = 'status ok';
      el.exportStatus.textContent = L.exportDone.replace('$1', String(rows.length));
    } catch (e) {
      el.exportStatus.className = 'status err';
      el.exportStatus.textContent = L.exportEmpty;
    }
  });

  // ---------- 初始化 ----------
  applyText();
  buildSwatches();
  buildTemplates();
  buildTierRows();
  try {
    chrome.storage.sync.get(DEFAULTS, (v) => {
      Object.assign(state, normalize(v || {}));
      renderAll();
    });
  } catch (e) {
    renderAll();
  }
  // 其他页面（弹窗）修改设置时同步刷新
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync') return;
      let has = false;
      for (const k in changes) {
        if (k in DEFAULTS) {
          state[k] = changes[k].newValue;
          has = true;
        }
      }
      if (has) {
        Object.assign(state, normalize(state));
        renderAll();
      }
    });
  } catch (e) {
    /* 忽略 */
  }
})();