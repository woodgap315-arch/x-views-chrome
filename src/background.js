// X Views Badge —— 后台 Service Worker：定时检查更新（只上报当前版本号，不采集任何浏览数据）
// 更新通道：https://43-156-84-100.sslip.io/xviews/latest.json
const UPDATE_API = 'https://43-156-84-100.sslip.io/xviews/latest.json';
const DEFAULT_DOWNLOAD = 'https://43-156-84-100.sslip.io/xviews/download';
const ALARM_NAME = 'xviews-update-check';
const CHECK_PERIOD_MIN = 360; // 每 6 小时检查一次

// 语义化版本比较：返回 1 / 0 / -1
function cmpVersion(a, b) {
  const pa = String(a || '0').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '0').split('.').map((x) => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

async function checkUpdate() {
  const current = chrome.runtime.getManifest().version;
  try {
    const res = await fetch(UPDATE_API + '?ver=' + encodeURIComponent(current) + '&t=' + Date.now(), {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const info = await res.json();
    const latest = String(info.version || '');
    const hasUpdate = !!latest && cmpVersion(latest, current) > 0;
    const payload = {
      ok: true,
      checkedAt: Date.now(),
      current,
      latest,
      hasUpdate,
      notes: info.notes || '',
      publishedAt: info.publishedAt || '',
      downloadUrl: info.downloadUrl || DEFAULT_DOWNLOAD,
      size: info.size || 0,
      error: '',
    };
    await chrome.storage.local.set({ xviewsUpdate: payload });
    try {
      if (hasUpdate) {
        await chrome.action.setBadgeBackgroundColor({ color: '#ff2e1a' });
        await chrome.action.setBadgeText({ text: 'NEW' });
      } else {
        await chrome.action.setBadgeText({ text: '' });
      }
    } catch (_) {
      /* 忽略 */
    }
    return payload;
  } catch (e) {
    const payload = {
      ok: false,
      checkedAt: Date.now(),
      current,
      hasUpdate: false,
      error: String((e && e.message) || e),
    };
    await chrome.storage.local.set({ xviewsUpdate: payload });
    return payload;
  }
}

function ensureAlarm() {
  try {
    chrome.alarms.create(ALARM_NAME, { periodInMinutes: CHECK_PERIOD_MIN });
  } catch (_) {
    /* 忽略 */
  }
}

chrome.runtime.onInstalled.addListener(() => {
  ensureAlarm();
  checkUpdate();
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  checkUpdate();
});

try {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm && alarm.name === ALARM_NAME) checkUpdate();
  });
} catch (_) {
  /* 忽略 */
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'xviews-check-update') {
    checkUpdate().then((r) => sendResponse(r));
    return true; // 异步回复
  }
});