/* 查找：一个框查遍全站——单词（全部课本词表）、汉字、语法点、课文句子。可以输汉字、假名、罗马字或中文。 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  const WB = ['c8n', 'c9', 'g1', 'g2', 'bj1', 'bj2', 'bj3', 'bj4', 'dc1', 'dc2'], LB = ['c8n', 'c9', 'g1', 'g2', 'bj1', 'bj2'];
  J.route('/search', async (p) => {
    const q0 = (p.q.q || '').trim();
    setTimeout(() => { const i = J.$('#sq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 30);
    let res = '';
    if (q0) {
      const q = q0, qk = JA.toHira(JA.ime(q, true)), isK = /^[a-z'\-]+$/i.test(q) ? qk : q;
      const words = [], seen = new Set();
      for (const b of WB) for (const w of await J.loadWords(b).catch(() => [])) { if (seen.has(w.id)) continue; if (w.ja.includes(q) || JA.toHira(w.kana).includes(JA.toHira(isK)) || (w.zh || '').includes(q)) { seen.add(w.id); words.push([w, b]); } if (words.length > 60) break; }
      await J.loadKanji().catch(() => 0); await J.opt('data/grammar.js');
      const kj = [...q].filter(c => J.KANJI && J.KANJI[c]);
      const gps = ((J.GRAMMAR || {}).points || []).filter(g => g.form.includes(q) || g.ex.some(e => JA.plain(e.x).includes(q))).slice(0, 20);
      const gks = [];
      if (J.has('data/gkgrammar.js')) {
        await J.need('data/gkgrammar.js');
        for (const d of J.GKG.yf2) for (const g of d.pts) if (JA.plain(g.form).includes(q)) gks.push([JA.plain(g.form), `#/gk/d/${d.n}`, `30 天 · 第 ${d.n} 天`]);
        for (const g of J.GKG.yf1.pats) if (JA.plain(g.form).includes(q) || g.mean.some(m => m.includes(q))) gks.push([JA.plain(g.form), `#/gk/pat/${g.n}`, '常考句型']);
      }
      const lines = [];
      for (const b of LB.filter(x => J.has(`data/lessons-${x}.js`))) { const d = await J.loadLessons(b).catch(() => null); if (!d) continue; for (const L of d.lessons) for (const s of L.secs) for (const x of s.b) for (const t of x.s || []) if (t.includes(q) && lines.length < 40) lines.push([t, b, L]); }
      res = `${kj.length ? `<div class="sec-title"><h2>汉字</h2></div><div class="row">${kj.map(c => `<a class="card flat hover" href="#/kanji/c/${c}" style="padding:10px 16px"><span lang="ja" style="font:600 34px var(--font-ja)">${c}</span> <span lang="ja" class="muted">${esc(J.KANJI[c].on.join('・'))}</span></a>`).join('')}</div>` : ''}
        <div class="sec-title"><h2>单词</h2><span class="small muted">${words.length}${words.length > 60 ? '+' : ''} 个</span></div>${words.length ? `<div class="wlist">${words.map(([w, b]) => J.wordRow(w, b).replace('</div></div>', `</div></div>`)).join('')}</div>` : '<p class="muted">没有找到单词</p>'}
        ${gps.length ? `<div class="sec-title"><h2>语法</h2></div><div class="row">${gps.map(g => `<a class="chip" href="#/grammar/p/${encodeURIComponent(g.id)}" lang="ja">${esc(g.form)}</a>`).join('')}</div>` : ''}
        ${gks.length ? `<div class="sec-title"><h2>高考语法</h2><span class="small muted">${gks.length} 个</span></div><div class="row">${gks.slice(0, 30).map(([f, h, w]) => `<a class="chip" href="${h}"><span lang="ja">${esc(f)}</span><span class="muted tiny">${w}</span></a>`).join('')}</div>` : ''}
        ${lines.length ? `<div class="sec-title"><h2>课文句子</h2></div><div class="stack">${lines.map(([t, b, L]) => `<div class="card row nowrap">${J.playBtn(t)}<div style="flex:1"><div lang="ja">${esc(t).replace(esc(q), `<mark>${esc(q)}</mark>`)}</div><a class="small" href="#/lesson/${b}/${L.n}">${esc(J.book(b).t)} · ${typeof L.n === 'number' ? '第' + L.n + '课' : esc(L.t)}</a></div></div>`).join('')}</div>` : ''}`;
    }
    return `<div class="ph"><div><div class="eyebrow">查找</div><h1>查词、查汉字、查课文</h1></div></div>
      <form class="row" onsubmit="location.hash='#/search?q='+encodeURIComponent(this.q.value);return false"><input class="input ja" id="sq" name="q" value="${esc(q0)}" placeholder="例：図書館 / としょかん / toshokan / 图书馆" style="flex:1"><button class="btn shu">查找</button></form>${res}`;
  }, { crumb: [['查找']] });
})();
