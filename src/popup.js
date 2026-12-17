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
const ANIMS = ['none', 'bounce', 'pulse', 'pop'];

const enabledEl = document.getElementById('enabled');
const formatEl = document.getElementById('format');
const colorEl = document.getElementById('color');
const animEl = document.getElementById('anim');
const tiersEl = document.getElementById('tiers');
const swatchEls = Array.from(document.querySelectorAll('.swatch'));
const diagBody = document.getElementById('diagBody');
const toastEl = document.getElementById('toast');
const btnExport = document.getElementById('btnExport');
const btnOptions = document.getElementById('btnOptions');
const verText = document.getElementById('verText');
const btnCheckUpdate = document.getElementById('btnCheckUpdate');
const updateStatus = document.getElementById('updateStatus');
const btnUpdate = document.getElementById('btnUpdate');
const UPDATE_PAGE = 'https://43-156-84-100.sslip.io/xviews/download';

function t(key, subs) {
  try {
    const m = chrome.i18n.getMessage(key, subs);
    if (m) return m;
  } catch (e) {
    /* 忽略 */
  }
  return key;
}

function applyI18n() {
  const set = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t(key);
  };
  set('titleText', 'extName');
  set('subText', 'popupSub');
  set('lblEnabled', 'lblEnabled');
  set('lblFormat', 'lblFormat');
  set('optAuto', 'optAuto');
  set('optExact', 'optExact');
  set('optCompact', 'optCompact');
  set('lblColor', 'lblColor');
  set('lblTiers', 'lblTiers');
  set('lblAnim', 'lblAnim');
  set('animBounce', 'animBounce');
  set('animPulse', 'animPulse');
  set('animPop', 'animPop');
  set('animNone', 'animNone');
  set('diagTitle', 'diagTitle');
  set('tipText', 'tipText');
  set('authorLink', 'authorLink');
  set('btnExport', 'btnExport');
  set('btnOptions', 'btnOptions');
  set('btnCheckUpdate', 'btnCheckUpdate');
  if (btnUpdate) btnUpdate.textContent = t('btnUpdate');
  diagBody.textContent = t('diagChecking');
  document.title = t('extName');

  swatchEls.forEach((btn) => {
    const k = btn.getAttribute('data-i18n-title');
    if (k) btn.title = t(k);
  });
  const ck = colorEl.getAttribute('data-i18n-title');
  if (ck) colorEl.title = t(ck);
}

function normColor(c) {
  return /^#[0-9a-f]{6}$/i.test(String(c || '')) ? String(c) : DEFAULT_COLOR;
}

applyI18n();

chrome.storage.sync.get(DEFAULTS, (v) => {
  enabledEl.checked = v.enabled !== false;
  formatEl.value = v.format || 'auto';
  colorEl.value = normColor(v.color);
  tiersEl.checked = v.tiers !== false;
  const a = String(v.anim || '');
  animEl.value = ANIMS.indexOf(a) !== -1 ? a : 'bounce';
});

enabledEl.addEventListener('change', () => {
  chrome.storage.sync.set({ enabled: enabledEl.checked });
});

formatEl.addEventListener('change', () => {
  chrome.storage.sync.set({ format: formatEl.value });
});

colorEl.addEventListener('input', () => {
  chrome.storage.sync.set({ color: normColor(colorEl.value) });
});

animEl.addEventListener('change', () => {
  chrome.storage.sync.set({ anim: animEl.value });
});

tiersEl.addEventListener('change', () => {
  chrome.storage.sync.set({ tiers: tiersEl.checked });
});

swatchEls.forEach((btn) => {
  btn.addEventListener('click', () => {
    const c = normColor(btn.getAttribute('data-color'));
    colorEl.value = c;
    chrome.storage.sync.set({ color: c });
  });
});

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function renderDiag(res) {
  if (!res || !res.ok) {
    diagBody.innerHTML =
      '<span class="bad">' + esc(t('diagDisconnected')) + '</span><br>' + esc(t('diagDisconnectedHint'));
    return;
  }
  const m = res.main;
  const lines = [];
  lines.push('<span class="ok">' + esc(t('diagScriptRunning')) + '</span>');
  lines.push(esc(t('diagArticles', [String(res.articles), String(res.rendered)])));
  lines.push(esc(t('diagCaptured', [String(res.captured)])));

  if (m) {
    lines.push('<span class="ok">' + esc(t('diagHookOk')) + '</span>');
    lines.push(esc(t('diagResponses', [String(m.responses), String(m.parsed), String(m.matched)])));
    if (m.lastOp) {
      const v =
        m.lastHasViews === null ? t('diagUnknown') : m.lastHasViews ? t('diagHasViews') : t('diagNoViews');
      lines.push(esc(t('diagLastOp', [m.lastOp, v])));
    }
  } else {
    lines.push('<span class="bad">' + esc(t('diagHookBad')) + '</span>');
  }
  diagBody.innerHTML = lines.join('<br>');
}

function refreshDiag() {
  return (async () => {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) {
        renderDiag(null);
        return;
      }
      const res = await Promise.race([
        chrome.tabs.sendMessage(tab.id, { type: 'xviews-diag' }),
        new Promise((r) => setTimeout(() => r(null), 1200)),
      ]);
      renderDiag(res);
    } catch (e) {
      renderDiag(null);
    }
  })();
}

function showToast(text) {
  if (!toastEl) return;
  toastEl.textContent = text || '';
}

function uiLang() {
  try {
    return (chrome.i18n.getUILanguage() || navigator.language || 'zh').toLowerCase();
  } catch (e) {
    return 'zh';
  }
}

function csvCell(v) {
  const s = String(v === undefined || v === null ? '' : v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function rowsToCsv(rows) {
  const zh = uiLang().indexOf('zh') === 0;
  const header = zh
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

if (btnOptions) {
  btnOptions.addEventListener('click', () => {
    try {
      chrome.runtime.openOptionsPage();
    } catch (e) {
      /* 忽略 */
    }
  });
}

if (btnExport) {
  btnExport.addEventListener('click', async () => {
    showToast(t('toastExporting'));
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab || !tab.id) {
        showToast(t('toastEmpty'));
        return;
      }
      const res = await chrome.tabs.sendMessage(tab.id, { type: 'xviews-export' });
      const rows = (res && res.rows) || [];
      if (!rows.length) {
        showToast(t('toastEmpty'));
        return;
      }
      downloadCsv(rows);
      showToast(t('toastDone', [String(rows.length)]));
    } catch (e) {
      showToast(t('toastEmpty'));
    }
  });
}

refreshDiag();

// ---------- 版本与更新检查 ----------
let currentVersion = '';
let updateDownloadUrl = UPDATE_PAGE;
try {
  currentVersion = chrome.runtime.getManifest().version;
} catch (e) {
  currentVersion = '';
}
if (verText) verText.textContent = currentVersion ? '当前版本 v' + currentVersion : '';

function renderUpdate(info) {
  if (!updateStatus) return;
  if (!info) return;
  if (info.error) {
    updateStatus.className = 'update-status';
    updateStatus.textContent = t('updateError');
    if (btnUpdate) btnUpdate.classList.add('hide');
    return;
  }
  if (info.hasUpdate) {
    updateStatus.className = 'update-status new';
    const notes = info.notes ? ' · ' + info.notes : '';
    updateStatus.textContent = (t('updateFound') || '发现新版本 v$1').replace('$1', info.latest) + notes;
    if (btnUpdate) {
      updateDownloadUrl = info.downloadUrl || UPDATE_PAGE;
      btnUpdate.classList.remove('hide');
    }
  } else {
    updateStatus.className = 'update-status ok';
    updateStatus.textContent = (t('updateLatest') || '已是最新版本（v$1）').replace('$1', info.latest || currentVersion);
    if (btnUpdate) btnUpdate.classList.add('hide');
  }
}

function requestUpdateCheck() {
  if (!btnCheckUpdate) return;
  btnCheckUpdate.disabled = true;
  if (updateStatus) {
    updateStatus.className = 'update-status';
    updateStatus.textContent = t('updateChecking');
  }
  try {
    chrome.runtime.sendMessage({ type: 'xviews-check-update' }, (res) => {
      btnCheckUpdate.disabled = false;
      if (chrome.runtime.lastError || !res) {
        if (updateStatus) updateStatus.textContent = t('updateError');
        return;
      }
      renderUpdate(res);
    });
  } catch (e) {
    btnCheckUpdate.disabled = false;
    if (updateStatus) updateStatus.textContent = t('updateError');
  }
}

if (btnCheckUpdate) btnCheckUpdate.addEventListener('click', requestUpdateCheck);
if (btnUpdate) {
  btnUpdate.addEventListener('click', () => {
    try {
      chrome.tabs.create({ url: updateDownloadUrl });
      showToast(t('updateOpen'));
    } catch (e) {
      /* 忽略 */
    }
  });
}

// 打开弹窗时：先显示缓存的上次结果，超过 10 分钟或从未检查过则自动检查一次
try {
  chrome.storage.local.get(['xviewsUpdate'], (v) => {
    const info = v && v.xviewsUpdate;
    if (info) renderUpdate(info);
    const stale = !info || !info.checkedAt || Date.now() - info.checkedAt > 10 * 60 * 1000;
    if (stale) requestUpdateCheck();
  });
} catch (e) {
  requestUpdateCheck();
}