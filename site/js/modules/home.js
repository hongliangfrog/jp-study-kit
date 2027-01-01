/* 首页：言の葉町小镇地图（Blender 渲染）+ 今日计划 + 「学完你能……」清单 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  // 地图上的地点：位置由 tools/blender/town.py 渲染时算出来写进 data/town.js；没有时用默认位置
  const SPOTS = [
    ['school', '学校', '学校', '#/kana', '五十音 · 发音', 22, 40], ['shrine', '神社', '神社', '#/kanji', '汉字', 78, 30], ['station', '駅', '车站', '#/books', '课文', 52, 26],
    ['shop', 'コンビニ', '便利店', '#/words', '单词', 36, 62], ['library', '図書館', '图书馆', '#/read', '阅读', 64, 56], ['post', '郵便局', '邮局', '#/write', '写作', 84, 64],
    ['park', '公園', '公园', '#/3d', '3D 场景', 14, 70], ['cafe', '喫茶店', '咖啡馆', '#ai', 'AI 伙伴', 48, 78], ['juku', '塾', '补习班', '#/exam', '高考', 70, 82], ['workshop', '工房', '工坊', '#/grammar', '语法', 30, 22],
  ];
  const greet = () => { const h = new Date().getHours(); return h < 10 ? ['おはよう！', '早上好'] : h < 18 ? ['こんにちは！', '下午好'] : ['こんばんは！', '晚上好']; };
  function streak() {
    const days = J.store.get('days', {}), out = []; let run = 0, broke = false;
    for (let i = 13; i >= 0; i--) { const d = J.day(Date.now() - i * 864e5); out.push(`<i class="${days[d] ? 'on' : ''} ${i === 0 ? 'today' : ''}" title="${String(d).slice(4, 6)}/${String(d).slice(6)}"></i>`); }
    // 连续天数：每周允许断一天不清零
    let gaps = 0;
    for (let i = 0; i < 365; i++) { const d = J.day(Date.now() - i * 864e5); if (days[d]) run++; else if (i === 0) continue; else if (++gaps > Math.floor(i / 7) + 1) break; }
    void broke;
    return { html: out.join(''), run };
  }
  /** 「学完你能……」：每条对应一组知识点，达到「记得」就点亮 */
  const CANDO = [
    ['读写全部平假名', () => J.kanaUtil.chars('seion', false).filter(c => J.level('k:' + c, ['r', 'l']) >= 2).length / 46],
    ['读写全部片假名', () => J.kanaUtil.chars('seion', true).filter(c => J.level('k:' + JA.toHira(c) + '@k', ['r', 'l']) >= 2).length / 46],
    ['听出清音和浊音、长音和短音', () => (J.store.get('sound', {}).pass || 0) / 3],
    ['做自我介绍（はじめまして……）', () => J.store.get('cando', {}).intro ? 1 : 0],
    ['会 100 个单词', () => count(100)], ['会 500 个单词', () => count(500)],
    ['把常用动词变成 ます形、て形、ない形', () => (J.store.get('conj', {}).ok || 0) / 60],
    ['读懂一篇课文会话并分角色朗读', () => (J.store.get('lessons', {}).done || 0) / 1],
    ['写一篇 300 字的日语作文', () => (J.store.get('write', {}).n || 0) / 1],
  ];
  function count(n) { const all = J.store.get('srs', {}); let k = 0; for (const key in all) if (key.startsWith('w:') && key.endsWith('|r') && all[key].s >= 3) k++; return k / n; }
  J.route('/', () => {
    const g = greet(), st = streak(), due = J.fsrs.stats().due, last = J.store.get('last', null);
    const spots = (J.TOWN && J.TOWN.spots) || {};
    const pins = SPOTS.map(([id, ja, zh, href, what, x, y]) => { const s = spots[id] || { x, y }; return `<a class="spot" href="${href}" style="left:${s.x}%;top:${s.y}%" ${href === '#ai' ? 'data-ai-open' : ''}><span class="pin">${what}<span class="ja" lang="ja">${ja}</span></span></a>`; }).join('');
    const cando = CANDO.map(([t, f]) => { let v = 0; try { v = Math.min(1, f() || 0); } catch (e) { v = 0; } return `<div class="cando ${v >= 1 ? 'on' : ''}"><span class="ck">${v >= 1 ? '✓' : ''}</span><div style="flex:1">${t}<div class="bar" style="height:5px;margin-top:4px"><i style="width:${Math.round(v * 100)}%"></i></div></div></div>`; }).join('');
    const img = J.TOWN ? `<img class="map" src="media/img/town.webp" alt="言の葉町：一座日本小镇，学校、神社、车站、便利店、图书馆、邮局、公园……每个地方是一个学习模块" width="1920" height="1080">` : `<div style="height:min(56vw,620px);background:linear-gradient(#bcd9e6,#e8f0e0)"></div>`;
    setTimeout(() => { const t = J.$('.town'); if (t && t.scrollWidth > t.clientWidth) t.scrollLeft = (t.scrollWidth - t.clientWidth) / 2; }, 0);
    return `<div class="town"><div class="town-in">${img}${pins}</div><div class="sky"><div class="hello"><b lang="ja">${g[0]}</b><span class="muted">${g[1]}！点地图上的地点开始学</span></div></div></div>
      <div class="wrap"><div class="today">
        <div class="card"><div class="row between"><h2 style="margin:0">今天的学习</h2><span class="small muted">20～40 分钟就够</span></div><p class="small muted" style="margin:4px 0 0">欢迎来到<b lang="ja">言の葉町</b>（ことのはまち）：小镇里每个地方是一种学法。按这四步走，每天都有进步。</p>
          <div class="plan-step ${due ? '' : 'done'}"><span class="n">1</span><div class="t">复习到期的内容<small>${due ? `${due} 项快忘了，先把它们捡回来` : '暂时没有到期的复习'}</small></div>${due ? '<a class="btn shu sm" href="#/review">开始</a>' : ''}</div>
          <div class="plan-step"><span class="n">2</span><div class="t">学一点新的<small>${last ? `上次学到：${esc(last.t)}` : '零基础从五十音开始；会假名的直接选课本'}</small></div><a class="btn sm" href="${last ? last.h : '#/kana'}">${last ? '继续' : '开始'}</a></div>
          <div class="plan-step"><span class="n">3</span><div class="t">开口说、动手写<small>跟读一段课文，或者和 AI 伙伴聊几句</small></div><a class="btn ghost sm" href="#/books">去课文</a></div>
          <div class="plan-step"><span class="n">4</span><div class="t">一分钟复盘<small>今天学会了什么？哪里还模糊？</small></div><a class="btn ghost sm" href="#/me">复盘</a></div>
          <div class="row between" style="margin-top:12px"><span class="small muted">最近两周 · 连续 ${st.run} 天（每周允许断一天）</span><div class="streak">${st.html}</div></div></div>
        <div class="card"><h2 style="margin:0 0 6px">学完你能……</h2><p class="small muted" style="margin:0 0 6px">能做的事越来越多，就是最好的奖励。</p>${cando}</div>
      </div>
      <div class="sec-title"><h2>所有地方</h2><span class="ja" lang="ja">まちの地図</span></div>
      <div class="grid g3">${J.MODS.map(m => `<a class="card hover mod c-${m.c}" href="${m.href}"><div class="art" ${m.icon.length === 1 ? 'lang="ja" style="font-family:var(--font-ja);font-weight:600"' : ''}>${m.icon}</div><div><h3>${m.name}</h3><p>${m.d}</p></div></a>`).join('')}</div></div>`;
  }, { full: true, crumb: [], tab: 'home' });
  // 记下最近学到哪儿（首页「继续」用）
  J.on('page', ({ path }) => { if (/^\/(lesson|words\/[^/]+\/[^/]+$|grammar\/|kana$|conj)/.test(path)) { const c = J.$$('#crumb span, #crumb a').map(x => x.textContent).filter(x => x !== '/').pop(); J.store.set('last', { h: location.hash, t: c || path }); } });
})();
