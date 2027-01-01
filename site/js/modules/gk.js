/* 高考语法讲解：《30 天搞定高考日语语法》（30 天 303 个语法点）和《高考日语语法思维导图全解》（45 张思维导图、112 个常考句型、190 条句型汇总）。
   学法：每天先读讲解 → 例句先猜意思再看中文 → 句型辨认（书上的例句挖空，进 FSRS 复习）→ 当天的真题。 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, ruby = s => JA.ruby(s || '', esc);
  const fmt = s => ruby(s).replace(/\n/g, '<br>').replace(/｜/g, '<span class="muted"> ｜ </span>');
  const need = () => J.need('data/gkgrammar.js').then(() => J.opt('data/audio-gkgrammar.js'));
  const PAL = ['shu', 'ai', 'matcha', 'yamabuki', 'sakura', 'fuji'];
  const done = () => J.store.get('gk', {}), mark = k => J.store.up('gk', {}, o => (o[k] = Date.now(), o));
  J.ERR.gk = J.ERR.gk || ['句型没认出来', '回到讲解看一眼「接续」和例句，再做一组。', '#/gk'];
  /* 思维导图的分类 → 真题分章（《思维导图全解》的真题按章分组） */
  const CH = { 助词: '一 助词', 副助词: '一 助词', 接续助词: '一 助词', 语气助词: '一 助词', 词尾活用: '二 动词', 动词: '二 动词', 名词: '三 名词', 形式名词: '三 名词', 副词: '四 其他词类', 量词与拟声拟态词: '四 其他词类', 敬语及交际用语: '五 敬语', 文化常识: '七 日本文化' };
  const dayTopic = d => `30天搞定 · 第${d.n}天 ${d.t}`;

  /* 例句：播放 + 日文（注音）+ 中文（先遮住，点一下看） */
  const exRow = (e, k) => `<div class="gk-ex" data-zh>${J.playBtn(e.s.join(''))}<div style="flex:1"><div lang="ja" class="gk-ja">${k != null ? `<span class="muted small">(${k + 1})</span> ` : ''}${ruby(e.x)}</div>${e.zh ? `<div class="small muted g-zh hide">${esc(e.zh)}</div>` : ''}</div></div>`;
  const table = rows => rows.length ? `<div class="tablewrap" style="margin-top:10px"><table class="ctable">${rows.map((r, i) => `<tr>${r.map(c => i === 0 && rows.length > 2 && r.every(x => !/[{]/.test(x)) ? `<th>${fmt(c)}</th>` : `<td>${fmt(c)}</td>`).join('')}</tr>`).join('')}</table></div>` : '';
  const descH = a => a.map(x => typeof x === 'string' ? `<p>${fmt(x)}</p>` : table(x.tb)).join('');
  const more = m => m.map(([k, t, ex, tb]) => `<div class="gk-more ${/注意|区别|辨析/.test(k) ? 'shu' : ''}"><div class="tip ${/注意|区别|辨析/.test(k) ? 'shu' : ''}"><b>${esc(k)}</b>　${fmt(t)}</div>${(ex || []).length ? `<div class="gk-exs">${ex.map(e => exRow(e)).join('')}</div>` : ''}${table(tb || [])}</div>`).join('');
  const allEx = q => q.ex.concat(...q.more.map(m => m[2] || []));
  function bindZh() {
    J.$$('.gk-ex').forEach(r => r.onclick = e => { if (e.target.closest('button')) return; const z = r.querySelector('.g-zh'); if (z) z.classList.toggle('hide'); });
    const a = J.$('#gk-zh-all'); if (a) a.onclick = () => { const hide = !J.$$('.g-zh.hide').length; J.$$('.g-zh').forEach(z => z.classList.toggle('hide', hide)); a.textContent = hide ? '显示全部中文' : '遮住中文'; };
  }

  /* ---------- 句型辨认题：书上的例句，把句型那一段挖空 ---------- */
  let C = null;
  function cands() {
    if (C) return C;
    const G = J.GKG, seen = new Set(); C = [];
    const add = c => { c.id = 'gk:' + J.hash(c.e.s[0]); if (!seen.has(c.id)) { seen.add(c.id); C.push(c); } };
    for (const d of G.yf2) for (const q of d.pts) for (const e of allEx(q)) if (e.b) add({ e, form: q.form, g: 'd' + d.n, href: `#/gk/d/${d.n}`, src: `30 天 · 第 ${d.n} 天`, mean: '' });
    for (const q of G.yf1.pats) for (const e of allEx(q)) if (e.b) add({ e, form: q.form, g: 'p', pn: q.n, href: `#/gk/pat/${q.n}`, src: '常考句型', mean: q.mean.join('；') });
    for (const r of G.yf1.table) if (r.ex && r.ex.b) add({ e: r.ex, form: r.form, g: 't', href: '#/gk/table', src: '句型汇总表', mean: r.mean });
    return C;
  }
  function item(c) {
    const ans = c.e.b[0], fp = JA.plain(c.form), same = C.filter(x => x.g === c.g);
    const bad = x => x === ans || x.includes(ans) || ans.includes(x) || fp.includes(x);
    let opts = J.uniq(J.shuffle(same.length >= 12 ? same : C).map(x => x.e.b[0]).filter(x => !bad(x))).slice(0, 3);
    if (opts.length < 3) opts = J.uniq(opts.concat(J.shuffle(C).map(x => x.e.b[0]).filter(x => !bad(x)))).slice(0, 3);
    return { id: c.id, dim: 'r', kind: 'choice', ask: `原句用的是哪个？<span class="small muted">（${esc(c.src)}）</span>`,
      prompt: `<div class="q-mid" lang="ja" style="font-size:21px;line-height:2.1;text-align:left">${ruby(c.e.b[1])}</div>${c.e.zh ? `<div class="small muted" style="text-align:center;margin-top:4px">${esc(c.e.zh)}</div>` : ''}`,
      options: J.shuffle([ans, ...opts]).map(x => ({ html: esc(x), val: x, ja: true })), answer: ans, cat: 'gk',
      why: `原句：<span lang="ja">${ruby(c.e.x)}</span><br>句型 <b lang="ja">${ruby(c.form)}</b>${c.mean ? '：' + esc(c.mean) : ''}　<a href="${c.href}">看讲解 →</a>`, after: () => J.say(c.e.s[0]) };
  }
  J.gkItem = async id => { await need(); const c = cands().find(x => x.id === id); return c ? item(c) : null; };
  const qCount = s => cands().filter(c => s === 'all' || c.g === s || (s[0] === 'p' && s !== 'p' && c.pn === +s.slice(1))).length;

  /* ---------- 首页 ---------- */
  J.route('/gk', async () => {
    await need();
    const G = J.GKG, D = done(), nd = G.yf2.filter(d => D['d' + d.n]).length;
    const cats = J.uniq(G.yf1.maps.map(m => m.cat));
    return `<div class="ph"><div><div class="eyebrow">高考语法 · こうこうぶんぽう</div><h1>高考日语语法：30 天过一轮，思维导图查漏</h1>
      <p class="lead">两本新东方讲义的讲解全部在这里：每个语法点有接续、说明和书上的例句（带注音、能朗读、中文先遮住）。学完一天做「句型辨认」（书上的例句挖空），再做当天的真题。做错的句型会按遗忘规律回到「今日复习」。</p></div>
      <div class="row"><a class="btn shu lg" href="#/gk/q?s=all">句型辨认 · 混合 15 题</a></div></div>
      <div class="grid g4">${[['30', '天', '每天一组语法点'], [G.yf2.reduce((a, d) => a + d.pts.length, 0), '个语法点', '30 天搞定'], [G.yf1.maps.length, '张思维导图', '思维导图全解'], [G.yf1.pats.length + ' + ' + G.yf1.table.length, '个句型', '详解 + 汇总表']].map(([n, u, d]) => `<div class="card"><div style="font-size:28px;font-weight:700">${n}<span class="small muted"> ${u}</span></div><div class="small muted">${d}</div></div>`).join('')}</div>
      <div class="sec-title"><h2>30 天搞定高考日语语法</h2><span class="small muted">已学完 ${nd} / 30 天</span><span class="sp"></span><a class="small" href="books/gk-yf2/index.html">📖 原书</a></div>
      <div class="grid g3">${G.yf2.map(d => `<a class="card hover gk-day ${D['d' + d.n] ? 'done' : ''}" href="#/gk/d/${d.n}"><div class="gk-dn">第 ${d.n} 天${D['d' + d.n] ? ' ✓' : ''}</div><h3 style="margin:4px 0">${fmt(d.t)}</h3><div class="small muted">${d.pts.length} 个语法点 · ${d.pts.reduce((a, q) => a + allEx(q).length, 0)} 个例句</div></a>`).join('')}</div>
      <div class="sec-title"><h2>高考日语语法思维导图全解</h2><span class="sp"></span><a class="small" href="books/gk-yf1/index.html">📖 原书</a></div>
      ${cats.map((c, i) => `<div class="card" style="margin-bottom:10px;border-left:5px solid var(--${PAL[i % 6]})"><b>${esc(c)}</b><div class="row" style="margin-top:8px">${G.yf1.maps.filter(m => m.cat === c).map(m => `<a class="chip" href="#/gk/map/${m.n}">${fmt(m.sub)}</a>`).join('')}</div></div>`).join('')}
      <div class="sec-title"><h2>常考句型 ${G.yf1.pats.length} 个</h2><span class="sp"></span><a class="btn ghost sm" href="#/gk/table">句型汇总表（${G.yf1.table.length} 条）</a><a class="btn ghost sm" href="#/gk/q?s=p">句型辨认</a></div>
      <div class="row">${G.yf1.pats.map(q => `<a class="chip ${D['p' + q.n] ? 'matcha' : ''}" href="#/gk/pat/${q.n}" lang="ja">${esc(JA.plain(q.form))}</a>`).join('')}</div>`;
  }, { crumb: [['高考语法']], tab: 'learn' });

  /* ---------- 30 天：某一天 ---------- */
  J.route('/gk/d/:n', async (p) => {
    await need();
    const G = J.GKG, d = G.yf2.find(x => x.n === +p.n); if (!d) return '<div class="empty">没有这一天</div>';
    J.crumb([['高考语法', '#/gk'], ['第 ' + d.n + ' 天']]);
    const prev = G.yf2.find(x => x.n === d.n - 1), next = G.yf2.find(x => x.n === d.n + 1), nq = qCount('d' + d.n);
    setTimeout(() => {
      bindZh();
      J.$$('[data-jump]').forEach(b => b.onclick = () => { const t = J.$('#pt-' + b.dataset.jump); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      J.$('#gk-done').onclick = () => { mark('d' + d.n); J.log({ m: 'gk', id: 'd' + d.n, ok: true, self: 1 }); J.toast('第 ' + d.n + ' 天完成 ✓'); J.$('#gk-done').textContent = '✓ 已学完'; };
    }, 0);
    return `<div class="ph"><div><div class="eyebrow">30 天搞定高考日语语法 · 第 ${d.n} 天</div><h1>${fmt(d.t)}</h1>${d.intro[0] ? `<p class="lead">${fmt(d.intro[0])}</p>` : ''}</div><a class="btn ghost" href="books/gk-yf2/index.html#p${d.p}">📖 原书</a></div>
      ${d.intro.length > 1 ? `<div class="tip ai">${d.intro.slice(1).map(fmt).join('<br>')}</div>` : ''}
      <div class="card" style="margin-top:14px"><div class="row between"><b>今天的路线</b><button class="btn ghost sm" id="gk-zh-all">显示全部中文</button></div>
        <div class="row" style="margin-top:8px">${['读讲解：接续 + 说明', '例句先猜意思，点一下看中文', `句型辨认 ${nq} 题`, '做当天真题'].map((s, i) => `<span class="chip"><b>${i + 1}</b>　${s}</span>`).join('')}</div>
        <div class="row" style="margin-top:10px">${d.pts.map(q => `<button class="chip" data-jump="${esc(q.n)}" lang="ja">${esc(JA.plain(q.form))}</button>`).join('')}</div></div>
      ${d.pts.map(q => `<div class="card block gk-pt" id="pt-${esc(q.n)}"><h3><span class="tag">${esc(q.n)}</span><span ${q.fj ? 'lang="ja" ' : ''}class="gk-form">${fmt(q.form)}</span></h3>
        ${q.conn ? `<div class="gk-conn"><span class="chip">接续</span> ${esc(q.conn)}</div>` : ''}
        ${q.desc.length ? `<div class="gk-desc">${descH(q.desc)}</div>` : ''}
        ${q.ex.length ? `<div class="gk-exs">${q.ex.map(exRow).join('')}</div>` : ''}${more(q.more)}${table(q.table)}</div>`).join('')}
      <div class="card block" style="background:var(--matcha-soft)"><h3>学完了？马上练</h3><p class="small muted">刚学完就提取一次，比再读一遍记得牢。</p>
        <div class="row">${nq ? `<a class="btn shu" href="#/gk/q?s=d${d.n}">句型辨认 ${Math.min(15, nq)} 题</a>` : ''}<a class="btn" href="#/exam/real?go=1&t=${encodeURIComponent(dayTopic(d))}">第 ${d.n} 天真题</a><button class="btn matcha" id="gk-done">${done()['d' + d.n] ? '✓ 已学完' : '✓ 这一天学完了'}</button><button class="btn ghost" data-ai-ask="${esc(`请用中文给高中生讲讲《30天搞定高考日语语法》第${d.n}天「${d.t}」里最容易考错的地方，再出两道选择题考我，先别给答案。`)}">🤖 让 AI 老师出题</button></div></div>
      <div class="row between" style="margin-top:20px">${prev ? `<a class="btn ghost" href="#/gk/d/${prev.n}">← 第 ${prev.n} 天</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#/gk/d/${next.n}">第 ${next.n} 天 →</a>` : '<a class="btn ghost" href="#/gk">回到目录</a>'}</div>`;
  }, { crumb: [['高考语法', '#/gk']], tab: 'learn' });

  /* ---------- 思维导图 ---------- */
  J.route('/gk/map/:n', async (p) => {
    await need();
    const G = J.GKG, m = G.yf1.maps.find(x => x.n === +p.n); if (!m) return '<div class="empty">没有这张导图</div>';
    J.crumb([['高考语法', '#/gk'], [m.cat + ' · ' + JA.plain(m.sub)]]);
    const br = []; let cur = null;
    for (const it of m.items) { if (it.h) br.push(cur = { h: it.h, ns: [] }); else { if (!cur) br.push(cur = { h: '', ns: [] }); cur.ns.push(it); } }
    const prev = G.yf1.maps.find(x => x.n === m.n - 1), next = G.yf1.maps.find(x => x.n === m.n + 1), ch = CH[m.cat];
    await J.opt('data/exam.js');
    const tops = ch ? J.uniq(((J.EXAM || {}).real || []).map(q => q.src).filter(s => s.startsWith('思维导图全解 · ' + ch))) : [];
    setTimeout(bindZh, 0);
    return `<div class="ph"><div><div class="eyebrow">思维导图全解 · ${esc(m.cat)} · ${m.n}/${G.yf1.maps.length}</div><h1>${fmt(m.sub)}</h1><p class="lead">一张导图一个主题：先扫一遍分支标题，说出你记得的用法，再展开看例句。</p></div><a class="btn ghost" href="books/gk-yf1/index.html#p${m.p}">📖 原书导图</a></div>
      <div class="mm">${br.map((b, i) => `<div class="mm-br" style="--c:var(--${PAL[i % 6]});--cs:var(--${PAL[i % 6]}-soft)">${b.h ? `<h3${/^[\u3040-\u30ff\s／/～〜・「」]+$/.test(JA.plain(b.h)) ? ' lang="ja"' : ''}>${fmt(b.h)}</h3>` : ''}${b.ns.map(n => `<div class="mm-n">${n.x ? `<div>${fmt(n.x)}</div>` : ''}${(n.ex || []).map(e => exRow(e)).join('')}</div>`).join('')}</div>`).join('')}</div>
      ${tops.length ? `<div class="sec-title"><h2>这一章的真题</h2></div><div class="row">${tops.map(t => `<a class="chip" href="#/exam/real?go=1&t=${encodeURIComponent(t)}">${esc(t.split(' · ')[1])}</a>`).join('')}</div>` : ''}
      <div class="row between" style="margin-top:20px">${prev ? `<a class="btn ghost" href="#/gk/map/${prev.n}">← ${esc(JA.plain(prev.sub))}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#/gk/map/${next.n}">${esc(JA.plain(next.sub))} →</a>` : '<span></span>'}</div>`;
  }, { crumb: [['高考语法', '#/gk']], tab: 'learn' });

  /* ---------- 常考句型详解 ---------- */
  J.route('/gk/pat/:n', async (p) => {
    await need();
    const P = J.GKG.yf1.pats, q = P.find(x => x.n === +p.n); if (!q) return '<div class="empty">没有这个句型</div>';
    J.crumb([['高考语法', '#/gk'], [JA.plain(q.form)]]);
    const i = P.indexOf(q), nq = qCount('p' + q.n);
    setTimeout(() => { bindZh(); J.$('#gk-done').onclick = () => { mark('p' + q.n); J.toast('记下了'); J.$('#gk-done').textContent = '✓ 已掌握'; }; }, 0);
    return `<div class="ph"><div><div class="eyebrow">思维导图全解 · 常考句型 ${q.n}/${P.length}</div><h1 lang="ja">${fmt(q.form)}</h1>${q.mean.length ? `<div class="row">${q.mean.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}</div><a class="btn ghost" href="books/gk-yf1/index.html#p${q.p}">📖 原书</a></div>
      ${q.conn ? `<div class="card"><span class="chip">接续</span> <span lang="ja" style="font-size:17px">${esc(q.conn)}</span></div>` : ''}
      ${q.ex.length ? `<div class="card block"><div class="row between"><h3 style="margin:0">例句：先猜意思，再点开中文</h3><button class="btn ghost sm" id="gk-zh-all">显示全部中文</button></div><div class="gk-exs">${q.ex.map(exRow).join('')}</div></div>` : ''}
      ${q.desc.length ? `<div class="card block"><h3>说明</h3>${descH(q.desc)}${more(q.more)}${table(q.table)}</div>` : more(q.more) + table(q.table)}
      <div class="card block"><h3>练习</h3><div class="row">${nq ? `<a class="btn shu" href="#/gk/q?s=p${q.n}">句型辨认 ${nq} 题</a>` : ''}<button class="btn matcha" id="gk-done">${done()['p' + q.n] ? '✓ 已掌握' : '✓ 我掌握了'}</button><button class="btn ghost" data-ai-ask="${esc(`请用中文给高中生讲讲日语句型「${JA.plain(q.form)}」（${q.mean.join('；')}），和意思相近的句型怎么区分，再出两道小题考我，先别给答案。`)}">🤖 让 AI 老师讲讲</button></div></div>
      <div class="row between" style="margin-top:20px">${P[i - 1] ? `<a class="btn ghost" href="#/gk/pat/${P[i - 1].n}" lang="ja">← ${esc(JA.plain(P[i - 1].form))}</a>` : '<span></span>'}${P[i + 1] ? `<a class="btn ghost" href="#/gk/pat/${P[i + 1].n}" lang="ja">${esc(JA.plain(P[i + 1].form))} →</a>` : '<span></span>'}</div>`;
  }, { crumb: [['高考语法', '#/gk']], tab: 'learn' });

  /* ---------- 句型汇总表 ---------- */
  J.route('/gk/table', async (p) => {
    await need();
    const T = J.GKG.yf1.table, pm = new Map(J.GKG.yf1.pats.map(q => [JA.plain(q.form).replace(/[～〜\s]/g, ''), q.n]));
    setTimeout(() => {
      const f = () => { const s = (J.$('#gt-q').value || '').trim(), star = J.$('#gt-star').checked; let n = 0; J.$$('#gt tr[data-k]').forEach(r => { const ok = (!star || r.dataset.star === '1') && (!s || r.dataset.k.includes(s)); r.style.display = ok ? '' : 'none'; n += ok; }); J.$('#gt-n').textContent = n; };
      J.$('#gt-q').oninput = f; J.$('#gt-star').onchange = f;
    }, 0);
    return `<div class="ph"><div><div class="eyebrow">思维导图全解 · 附录</div><h1>高考常考句型汇总表</h1><p class="lead">${T.length} 条句型，★ 是书上标的高频句型。点例句可以听；句型带链接的有详细讲解。</p></div><a class="btn shu" href="#/gk/q?s=t">句型辨认</a></div>
      <div class="row"><input class="input" id="gt-q" placeholder="搜句型或中文意思，例：わけ / 不得不" style="flex:1;min-width:200px"><label class="chip"><input type="checkbox" id="gt-star"> 只看 ★</label><span class="small muted">显示 <b id="gt-n">${T.length}</b> 条</span></div>
      <div class="tablewrap" style="margin-top:12px"><table class="ctable" id="gt"><tr><th>#</th><th>句型</th><th>接续</th><th>意义</th><th>例句</th></tr>${T.map(r => { const k = JA.plain(r.form).replace(/[～〜\s]/g, ''), pn = pm.get(k); return `<tr data-k="${esc(k + ' ' + r.mean)}" data-star="${r.star ? 1 : 0}"><td class="small muted">${r.n}</td><td lang="ja" style="white-space:nowrap">${r.star ? '<b style="color:var(--shu)">★</b> ' : ''}${pn ? `<a href="#/gk/pat/${pn}">${ruby(r.form)}</a>` : ruby(r.form)}</td><td class="small" lang="ja">${esc(r.conn)}</td><td class="small">${esc(r.mean)}</td><td lang="ja">${r.ex ? `<div data-say="${esc(r.ex.s.join(''))}" style="cursor:pointer">${ruby(r.ex.x)}</div>${r.ex.zh ? `<div class="small muted">${esc(r.ex.zh)}</div>` : ''}` : ''}</td></tr>`; }).join('')}</table></div>`;
  }, { crumb: [['高考语法', '#/gk'], ['句型汇总表']], tab: 'learn' });

  /* ---------- 句型辨认练习 ?s=all | d<天> | p（全部详解句型）| p<号> | t（汇总表） ---------- */
  J.route('/gk/q', async (p, main) => {
    await need();
    const s = p.q.s || 'all', pool = cands().filter(c => s === 'all' || c.g === s || (s[0] === 'p' && s !== 'p' && c.pn === +s.slice(1)));
    if (!pool.length) return '<div class="empty">这一部分没有可以挖空的例句</div>';
    const back = s[0] === 'd' ? '#/gk/d/' + s.slice(1) : /^p\d/.test(s) ? '#/gk/pat/' + s.slice(1) : s === 't' ? '#/gk/table' : '#/gk';
    J.runQuiz(main, { items: J.sample(pool, Math.min(15, pool.length)).map(item), back, mod: 'gk', again: () => J.render() });
  }, { crumb: [['高考语法', '#/gk'], ['句型辨认']], tab: 'learn' });
})();
