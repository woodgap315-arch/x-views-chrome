const DEFAULTS = { enabled: true, format: 'auto', color: '#1d9bf0', anim: 'bounce', tiers: true };
const DEFAULT_COLOR = '#1d9bf0';
const ANIMS = ['none', 'bounce', 'pulse', 'pop'];

const enabledEl = document.getElementById('enabled');
const formatEl = document.getElementById('format');
const colorEl = document.getElementById('color');
const animEl = document.getElementById('anim');
const tiersEl = document.getElementById('tiers');
const swatchEls = Array.from(document.querySelectorAll('.swatch'));
const diagBody = document.getElementById('diagBody');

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

async function refreshDiag() {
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
}

refreshDiag();