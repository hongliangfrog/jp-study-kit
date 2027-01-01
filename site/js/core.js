/* 核心：工具函数、存储（ja- 前缀）、路由、按需加载脚本、提示框/弹层、学习记录。全站命名空间 window.J */
(function () {
  'use strict';
  const J = window.J = window.J || {};
  J.version = '1.0.0';
  const $ = J.$ = (s, r = document) => r.querySelector(s);
  J.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  J.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
  J.sleep = ms => new Promise(r => setTimeout(r, ms));
  J.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  J.pick = a => a[Math.random() * a.length | 0];
  J.sample = (a, n) => J.shuffle(a).slice(0, n);
  J.uniq = a => [...new Set(a)];
  J.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  J.day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  J.now = () => Date.now();
  /** FNV-1a（按 UTF-16 码元）+ 长度：Python 端 tools/audio_key.py 用同一算法给音频文件命名 */
  J.hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0') + s.length.toString(36); };

  /* ---------- 存储：所有键都以 ja- 开头，导出/导入/清空按前缀覆盖全部 ---------- */
  const P = 'ja-';
  const S = J.store = {
    prefix: P,
    get(k, d) { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { J.toast('浏览器存储满了，请到「我的」导出备份'); } return v; },
    up(k, d, f) { const v = f(S.get(k, d)); S.set(k, v); return v; },
    keys() { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(P)) o.push(k); } return o.sort(); },
    dump() { const o = {}; for (const k of S.keys()) o[k] = localStorage.getItem(k); return { app: 'kotonoha', v: 1, at: new Date().toISOString(), data: o }; },
    load(obj) {
      if (!obj || obj.app !== 'kotonoha' || typeof obj.data !== 'object') throw new Error('不是本站导出的备份文件');
      let n = 0; for (const [k, v] of Object.entries(obj.data)) if (k.startsWith(P) && typeof v === 'string') { localStorage.setItem(k, v); n++; }
      return n;
    },
    clear() { const ks = S.keys(); ks.forEach(k => localStorage.removeItem(k)); return ks.length; },
  };
  J.set = (k, v) => { const o = S.get('set', {}); if (v === undefined) return o[k]; o[k] = v; S.set('set', o); return v; };
  J.setting = (k, d) => { const v = S.get('set', {})[k]; return v === undefined ? d : v; };

  /* ---------- 学习记录：每次作答一条，供复盘、诊断、AI 助教使用 ---------- */
  J.log = function (rec) {
    rec = Object.assign({ t: Date.now() }, rec);
    S.up('log', [], a => { a.push(rec); return a.length > 4000 ? a.slice(-4000) : a; });
    S.up('days', {}, o => { const d = J.day(); o[d] = (o[d] || 0) + 1; return o; });
    J.emit('log', rec);
    return rec;
  };
  const subs = {};
  J.on = (ev, f) => (subs[ev] = subs[ev] || []).push(f);
  J.emit = (ev, x) => (subs[ev] || []).forEach(f => { try { f(x); } catch (e) { console.warn(e); } });

  /* ---------- 按需加载脚本（file:// 下不能 fetch，数据都做成 .js） ---------- */
  const loaded = {};
  J.need = function (...srcs) {
    return Promise.all(srcs.flat().map(src => loaded[src] || (loaded[src] = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = src; s.async = false; s.onload = () => ok(); s.onerror = () => { delete loaded[src]; no(new Error('加载失败：' + src)); };
      document.head.appendChild(s);
    }))));
  };

  /** 可选数据：清单里没有就不请求（data/manifest.js 由 tools/build_manifest.py 生成） */
  J.opt = function (...srcs) { return Promise.all(srcs.flat().map(src => (J.MANIFEST && !J.MANIFEST[src]) ? Promise.resolve(0) : J.need(src).catch(() => 0))); };
  J.has = src => !J.MANIFEST || !!J.MANIFEST[src];

  /* ---------- 提示框、弹层 ---------- */
  let tt;
  J.toast = function (msg, ms = 2200) {
    let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = msg; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), ms);
  };
  J.sheet = function (html, opt = {}) {
    J.closeSheet();
    const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'sheet';
    bg.innerHTML = `<div class="sheet ${opt.cls || ''}" role="dialog" aria-modal="true"><button class="icon-btn x" data-close aria-label="关闭">✕</button>${html}</div>`;
    bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) J.closeSheet(); });
    document.body.appendChild(bg);
    if (opt.onOpen) opt.onOpen(bg.firstChild);
    return bg.firstChild;
  };
  J.closeSheet = () => { const s = $('#sheet'); if (s) { s.remove(); J.emit('sheet-close'); } };
  addEventListener('keydown', e => { if (e.key === 'Escape') J.closeSheet(); });

  /* ---------- 路由：#/路径/参数 ---------- */
  const routes = [];
  J.route = (pattern, fn, meta = {}) => routes.push({ re: new RegExp('^' + pattern.replace(/:(\w+)/g, '([^/]+)') + '/?$'), keys: (pattern.match(/:(\w+)/g) || []).map(k => k.slice(1)), fn, meta });
  J.cleanup = [];
  J.onLeave = f => J.cleanup.push(f);
  J.go = h => { if (location.hash === h) J.render(); else location.hash = h; };
  J.render = async function () {
    const hash = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
    const [path, qs] = hash.split('?');
    J.cleanup.splice(0).forEach(f => { try { f(); } catch (e) { console.warn(e); } });
    J.stopAudio && J.stopAudio();
    J.closeSheet();
    const main = $('main');
    for (const r of routes) {
      const m = path.match(r.re); if (!m) continue;
      const params = {}; r.keys.forEach((k, i) => params[k] = decodeURIComponent(m[i + 1]));
      params.q = Object.fromEntries(new URLSearchParams(qs || ''));
      main.className = r.meta.full ? 'full' : '';
      J.crumb(r.meta.crumb || []);
      J.$$('#botnav a, #sidenav a').forEach(a => a.classList.toggle('on', (r.meta.tab || '') === a.dataset.tab));
      try {
        const out = await r.fn(params, main);
        if (typeof out === 'string') main.innerHTML = out;
      } catch (e) { console.error(e); main.innerHTML = `<div class="empty"><span class="big">🍂</span>这一页出了点问题：${J.esc(e.message)}<br><a href="#/">回到首页</a></div>`; }
      main.classList.remove('page-enter'); void main.offsetWidth; main.classList.add('page-enter');
      if (!params.q.keep) scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
      J.emit('page', { path, params });
      return;
    }
    main.innerHTML = '<div class="empty"><span class="big">🗺️</span>没有找到这一页。<br><a href="#/">回到言の葉町</a></div>';
  };
  J.crumb = function (items) {
    const el = $('#crumb'); if (!el) return;
    el.innerHTML = items.map((it, i) => (i ? '<span class="sep">/</span>' : '') + (it[1] ? `<a href="${it[1]}">${J.esc(it[0])}</a>` : `<span>${J.esc(it[0])}</span>`)).join('');
    document.title = (items.length ? items[items.length - 1][0] + ' · ' : '') + '言の葉町 · 日语互动学习站';
  };
  addEventListener('hashchange', () => J.render());
})();
