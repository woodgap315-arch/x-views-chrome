const DEFAULTS = { enabled: true, format: 'auto' };

const enabledEl = document.getElementById('enabled');
const formatEl = document.getElementById('format');
const diagBody = document.getElementById('diagBody');

chrome.storage.sync.get(DEFAULTS, (v) => {
  enabledEl.checked = v.enabled !== false;
  formatEl.value = v.format || 'auto';
});

enabledEl.addEventListener('change', () => {
  chrome.storage.sync.set({ enabled: enabledEl.checked });
});

formatEl.addEventListener('change', () => {
  chrome.storage.sync.set({ format: formatEl.value });
});

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function renderDiag(res) {
  if (!res || !res.ok) {
    diagBody.innerHTML =
      '<span class="bad">未连接到 X 页面</span><br>' +
      '请在已打开的 x.com 标签页刷新一次，再点开此弹窗。';
    return;
  }
  const m = res.main;
  const lines = [];
  lines.push('<span class="ok">内容脚本：运行中</span>');
  lines.push('页面帖子数：' + res.articles + '　已注入浏览数：' + res.rendered);
  lines.push('已捕获浏览数：' + res.captured + ' 条');

  if (m) {
    lines.push('<span class="ok">接口钩子：正常</span>');
    lines.push(
      '已拦截接口响应：' + m.responses + ' 个（解析成功 ' + m.parsed + '，含浏览数字段 ' + m.matched + '）'
    );
    if (m.lastOp) {
      const v = m.lastHasViews === null ? '未知' : m.lastHasViews ? '含 views' : '不含 views';
      lines.push('最近接口：' + esc(m.lastOp) + ' · ' + v);
    }
  } else {
    lines.push('<span class="bad">接口钩子：无响应</span>（主世界脚本未运行或被覆盖）');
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