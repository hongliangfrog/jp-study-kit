/* 图书馆 · 分级阅读：只用学过的词写成的小故事（已学词覆盖率 ≥ 95%，程序核对过）。注音可开关，逐句朗读，读后理解题。 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, ruby = s => JA.ruby(s || '', esc);
  const need = () => J.opt('data/reading.js', 'data/audio-reading.js');
  J.route('/read', async () => {
    await need().catch(() => 0);
    const R = J.READING || [], done = J.store.get('readdone', {});
    const lv = J.uniq(R.map(r => r.lv));
    return `<div class="ph"><div><div class="eyebrow">图书馆 · よみもの</div><h1>分级阅读：读得懂，才读得多</h1>
      <p class="lead">研究发现，一篇文章里认识的词要达到 95%～98%，才能真正读懂、顺便学会新词。这里的每篇小故事都只用对应级别课本里学过的词写成，程序逐词核对过覆盖率；少数生词在文末列出。故事和译文由 AI 起草，可能有不自然的地方。</p></div></div>
      ${lv.map(l => { const rs = R.filter(r => r.lv === l); return `<div class="sec-title"><h2>${l} · ${esc(rs[0].lvn)}</h2></div><div class="grid g3">${rs.map(r => `<a class="card hover" href="#/read/${encodeURIComponent(r.id)}"><div class="row between"><span class="chip ${done[r.id] ? 'matcha' : ''}">${done[r.id] ? '✓ 读过' : esc(r.topic)}</span><span class="small muted">已学词 ${Math.round(r.cov * 100)}%</span></div><h3 lang="ja" style="margin:10px 0 4px">${ruby(r.tf)}</h3><div class="small muted">${r.s.length} 句 · ${r.q.length} 道理解题</div></a>`).join('')}</div>`; }).join('') || '<div class="empty"><span class="big">📖</span>分级读物生成中…</div>'}
      <div class="sec-title"><h2>课本里的阅读文章</h2></div><p class="muted">课本「ステップ2」的读一读、书信和短文在 <a href="#/books">课文车站</a> 里，可以点读和跟读。</p>`;
  }, { crumb: [['图书馆']], tab: 'learn' });
  J.route('/read/:id', async (p, main) => {
    await need();
    const r = (J.READING || []).find(x => x.id === p.id); if (!r) return '<div class="empty">没有这篇</div>';
    J.crumb([['图书馆', '#/read'], [r.t]]);
    main.innerHTML = `<div class="ph"><div><div class="eyebrow">${r.lv} · ${esc(r.lvn)} · ${esc(r.topic)}</div><h1 lang="ja">${ruby(r.tf)}</h1></div><div class="row"><button class="btn shu" id="rd-play">▶ 全文朗读</button><label class="chip"><input type="checkbox" id="rd-zh"> 显示中文</label></div></div>
      <div class="para zh-off" id="rd" lang="ja" style="font-size:21px;line-height:2.3">${r.s.map((s, i) => `<span class="s" data-i="${i}" data-say="${esc(s.p)}">${ruby(s.x)}</span><span class="zt" style="display:block;font-size:14px;margin:-4px 0 6px" lang="zh-CN">${esc(s.zh)}</span>`).join('')}</div>
      ${r.unk.length ? `<p class="small muted">文中少量生词：<span lang="ja">${r.unk.map(esc).join('、')}</span>（遇到不懂的，先根据上下文猜）</p>` : ''}
      <div class="row" style="margin-top:16px"><button class="btn" id="rd-q">读完了，做理解题</button><a class="btn ghost" data-ai-ask="我刚读完分级读物《${esc(r.t)}》，请用中文问我两个关于内容的问题，我用日语回答，你帮我改错。">🤖 和 AI 老师聊聊这篇</a></div>`;
    main.querySelector('#rd-zh').onchange = e => main.querySelector('#rd').classList.toggle('zh-off', !e.target.checked);
    main.querySelector('#rd-play').onclick = async e => { const b = e.target; if (b.dataset.on) { b.dataset.on = ''; J.stopAudio(); b.textContent = '▶ 全文朗读'; return; } b.dataset.on = 1; b.textContent = '■ 停止'; for (const el of main.querySelectorAll('#rd .s')) { if (!b.dataset.on || !b.isConnected) break; el.classList.add('on'); await J.say(el.dataset.say); el.classList.remove('on'); } b.dataset.on = ''; b.textContent = '▶ 全文朗读'; };
    main.querySelector('#rd-q').onclick = () => {
      const items = r.q.map((q, i) => ({ id: 'rd:' + r.id + ':' + i, dim: 'r', kind: 'choice', ask: '根据短文回答', prompt: `<div class="q-mid" lang="ja" style="font-size:22px">${esc(q.q)}</div>`, options: q.o.map((o, k) => ({ html: esc(o), val: k, ja: true })), answer: q.a, cat: 'meaning', why: `原文：<span lang="ja">${esc(q.ev)}</span>` }));
      if (!items.length) return J.toast('这篇没有理解题');
      J.runQuiz(main, { items, back: '#/read', mod: 'read', noRequeue: true, onDone: () => J.store.up('readdone', {}, o => (o[r.id] = Date.now(), o)) });
    };
  }, { crumb: [['图书馆', '#/read']], tab: 'learn' });
})();
