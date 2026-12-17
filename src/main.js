// X 浏览量直显 —— 页面主世界脚本（MAIN world）
// 职责：拦截 X 自身的 GraphQL 接口响应，提取每条帖子的浏览量，用 postMessage 交给内容脚本。
// 只读页面已返回的数据，不发起任何额外网络请求，也不向外部发送数据。
(() => {
  'use strict';

  const SOURCE = 'x-views';
  const store = new Map(); // tweetId(string) -> count(number)
  const stats = {
    hookAlive: true,
    fetchSeen: 0, // 看到的所有 fetch 请求数
    graphqlSeen: 0, // 其中命中 graphql 路径的请求数
    responses: 0, // 成功读取文本的 graphql 响应数
    parsed: 0, // 成功解析 JSON 的响应数
    matched: 0, // 含浏览量字段的响应数
    lastOp: '',
    lastHasViews: null,
  };

  function isTarget(url) {
    if (!url || typeof url !== 'string') return false;
    return url.indexOf('/graphql/') !== -1;
  }

  function opName(url) {
    const m = String(url).match(/\/graphql\/[^/]+\/([A-Za-z0-9_]+)/);
    return m ? m[1] : '';
  }

  // 遍历 JSON，收集所有带浏览量字段的推文对象
  // 兼容字段位置：obj.views.count（新）或 obj.ext_views.count（旧），均为字符串
  // 不严格依赖 __typename，只要对象带 rest_id 且有 views / ext_views 即可
  function collect(root) {
    const found = {};
    let changed = false;
    const stack = [root];

    while (stack.length) {
      const node = stack.pop();
      if (!node || typeof node !== 'object') continue;

      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) stack.push(node[i]);
        continue;
      }

      if (typeof node.rest_id === 'string' && node.rest_id) {
        let raw;
        if (node.views && node.views.count !== undefined && node.views.count !== null) {
          raw = node.views.count;
        } else if (node.ext_views && node.ext_views.count !== undefined && node.ext_views.count !== null) {
          raw = node.ext_views.count;
        }
        if (raw !== undefined && raw !== '') {
          const n = Number(String(raw).replace(/,/g, ''));
          if (Number.isFinite(n) && n >= 0) {
            const prev = store.get(node.rest_id);
            if (prev !== n) {
              store.set(node.rest_id, n);
              found[node.rest_id] = n;
              changed = true;
            }
          }
        }
      }

      for (const k in node) {
        const v = node[k];
        if (v && typeof v === 'object') stack.push(v);
      }
    }

    return changed ? found : null;
  }

  function broadcast(type, data, extra) {
    try {
      window.postMessage(Object.assign({ source: SOURCE, dir: 'to-content', type, data }, extra || {}), '*');
    } catch (_) {
      /* 忽略 */
    }
  }

  function processText(text, url) {
    stats.responses++;
    stats.lastOp = opName(url || '');
    if (!text || text.length < 40) {
      stats.lastHasViews = false;
      return;
    }
    if (text.indexOf('"rest_id"') === -1) {
      stats.lastHasViews = false;
      return;
    }
    const hasViews = text.indexOf('"views"') !== -1 || text.indexOf('"ext_views"') !== -1;
    stats.lastHasViews = hasViews;

    let json;
    try {
      json = JSON.parse(text);
      stats.parsed++;
    } catch (_) {
      return;
    }

    const found = collect(json);
    if (found) {
      stats.matched++;
      broadcast('views', found);
    }
  }

  // 1) 钩住 fetch
  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (...args) {
      const p = origFetch.apply(this, args);
      try {
        stats.fetchSeen++;
        const input = args[0];
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (isTarget(url)) {
          stats.graphqlSeen++;
          p.then((res) => {
            try {
              if (res && typeof res.clone === 'function') {
                res.clone().text().then((t) => processText(t, url)).catch(() => {});
              }
            } catch (_) {
              /* 忽略 */
            }
          }).catch(() => {});
        }
      } catch (_) {
        /* 忽略 */
      }
      return p;
    };
  }

  // 2) 钩住 XMLHttpRequest（兜底）
  try {
    const origOpen = XMLHttpRequest.prototype.open;
    const origSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      try {
        this.__xvUrl = typeof url === 'string' ? url : String(url);
      } catch (_) {
        /* 忽略 */
      }
      return origOpen.call(this, method, url, ...rest);
    };

    XMLHttpRequest.prototype.send = function (...args) {
      try {
        if (isTarget(this.__xvUrl)) {
          stats.graphqlSeen++;
          this.addEventListener('load', () => {
            try {
              if (this.responseType === '' || this.responseType === 'text') {
                processText(this.responseText, this.__xvUrl);
              } else if (this.responseType === 'json' && this.response) {
                processText(JSON.stringify(this.response), this.__xvUrl);
              }
            } catch (_) {
              /* 忽略 */
            }
          });
        }
      } catch (_) {
        /* 忽略 */
      }
      return origSend.apply(this, args);
    };
  } catch (_) {
    /* 忽略 */
  }

  // 3) 响应内容脚本的快照 / 诊断请求
  window.addEventListener('message', (ev) => {
    if (ev.source !== window) return;
    const d = ev.data;
    if (!d || d.source !== SOURCE || d.dir !== 'to-main') return;

    if (d.type === 'snapshot-request') {
      const obj = {};
      store.forEach((v, k) => {
        obj[k] = v;
      });
      broadcast('snapshot', obj);
    } else if (d.type === 'diag-request') {
      const obj = Object.assign({}, stats, { captured: store.size });
      broadcast('diag-response', obj, { reqId: d.reqId });
    }
  });
})();