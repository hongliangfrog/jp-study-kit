/* 课文车站：课本同步。课文点读、会话动画、角色扮演、跟读比音高、听写、生词、语法讲解、助词填空和语序排序 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  const LBOOKS = ['c8n', 'c9', 'g1', 'g2', 'bj1', 'bj2'];
  const AVC = { N: '#d9503b', K: '#2d5b88', N2: '#ec9fb0', K2: '#4f9466' };
  J.loadLessons = b => J.need(`data/lessons-${b}.js`).then(() => J.opt(`data/audio-lessons-${b}.js`)).then(() => (J.LESSONS || {})[b]);
  const lid = (b, n) => `L:${b}:${n}`;
  const ruby = s => JA.ruby(s || '', esc);
  const SKIND = { step: ['课文', 'ai'], task: ['任务', 'matcha'], tip: ['提示', 'yamabuki'], warm: ['导入', 'yamabuki'], other: ['', ''], ex: ['练习', 'fuji'] };

  J.route('/books', async () => {
    const data = await Promise.all(LBOOKS.filter(b => J.has(`data/lessons-${b}.js`)).map(b => J.loadLessons(b).then(d => [b, d]).catch(() => [b, null])));
    const ok = data.filter(([, d]) => d && d.lessons.length);
    return `<div class="ph"><div><div class="eyebrow">课文车站 · きょうかしょ</div><h1>和课本同步：一课一站</h1>
      <p class="lead">每一课：先看「会话动画」整体感知 → 点读课文、看注音和译文 → 角色扮演开口说 → 跟读比音高 → 听写 → 语法和练习。日文全部来自课本原文。</p></div></div>
      ${J.GROUPS.filter(g => ok.some(([b]) => J.book(b) && J.book(b).g === g)).map(g => `<div class="sec-title"><h2>${g}</h2></div><div class="grid g3">${ok.filter(([b]) => J.book(b).g === g).map(([b, d]) => {
        const ls = d.lessons.filter(l => typeof l.n === 'number'), done = ls.filter(l => J.store.get('ldone', {})[lid(b, l.n)]).length;
        return `<a class="card hover bookcard" href="#/books/${b}"><div class="cov"><img src="books/${b}/img/t001.webp" alt="" loading="lazy"></div><div class="info"><h3>${esc(J.book(b).t)}</h3><div class="small muted">${ls.length} 课 · 学完 ${done} 课</div><div class="bar" style="margin-top:auto"><i style="width:${J.pct(done, ls.length)}%"></i></div></div></a>`; }).join('')}</div>`).join('')}`;
  }, { crumb: [['课文车站']], tab: 'learn' });

  J.route('/books/:b', async (p) => {
    const d = await J.loadLessons(p.b), bk = J.book(p.b);
    J.crumb([['课文车站', '#/books'], [bk.t]]);
    const units = []; for (const L of d.lessons) { const u = L.unit || ''; let g = units.find(x => x.u === u); if (!g) units.push(g = { u, ls: [] }); g.ls.push(L); }
    const done = J.store.get('ldone', {});
    return `<div class="ph"><div><div class="eyebrow">${esc(bk.g)}</div><h1>${esc(bk.t)}</h1><p class="lead">${esc(bk.note || '')}</p></div><a class="btn ghost" href="books/${p.b}/index.html">📖 看原书</a></div>
      ${units.map(g => `<div class="sec-title"><h2>${esc(g.u || '课文')}</h2></div><div class="grid g3">${g.ls.map(L => `<a class="card hover" href="#/lesson/${p.b}/${L.n}"><div class="row between nowrap"><span class="chip ${done[lid(p.b, L.n)] ? 'matcha' : ''}">${typeof L.n === 'number' ? '第 ' + L.n + ' 课' : esc(L.t)}</span><span class="small muted">p.${L.p0}–${L.p1}</span></div>
        <h3 lang="ja" style="margin:10px 0 4px;font-size:20px">${typeof L.n === 'number' ? ruby(L.t) : ''}</h3><div class="small muted">${L.secs.filter(s => s.k === 'step').length} 段课文 · ${L.secs.reduce((n, s) => n + s.b.filter(x => x.t === 'w').length, 0)} 个生词 · ${L.secs.reduce((n, s) => n + (s.g || []).length, 0)} 个语法点</div></a>`).join('')}</div>`).join('')}`;
  }, { crumb: [['课文车站', '#/books']], tab: 'learn' });

  /* ---------- 一课 ---------- */
  const TABS = [['text', '📄 课文'], ['play', '🎬 会话动画'], ['role', '🎭 角色扮演'], ['shadow', '🎙 跟读'], ['dict', '✍️ 听写'], ['words', '🗂 生词'], ['gram', '🧩 语法'], ['ex', '📝 练习']];
  J.route('/lesson/:b/:n', async (p, main) => {
    const d = await J.loadLessons(p.b), bk = J.book(p.b);
    const L = d.lessons.find(x => String(x.n) === p.n); if (!L) return '<div class="empty">没有这一课</div>';
    await J.need('js/pitch.js'); await J.opt(`data/f0-lessons-${p.b}.js`);
    const tab = p.q.t || 'text';
    J.crumb([['课文车站', '#/books'], [bk.t, '#/books/' + p.b], [typeof L.n === 'number' ? `第${L.n}课` : L.t]]);
    const idx = d.lessons.indexOf(L), prev = d.lessons[idx - 1], next = d.lessons[idx + 1];
    const goal = (L.secs[0] && L.secs[0].b.find(x => x.t === 'zh')) || null;
    main.innerHTML = `<div class="lesson-hero"><div class="row between"><span class="chip">${esc(L.unit || bk.t)}</span><a class="chip" href="books/${p.b}/index.html#p${L.p0}" title="原书第 ${L.p0} 页">📖 原书 p.${L.p0}–${L.p1}</a></div>
        <h1 lang="ja" style="margin:12px 0 6px">${typeof L.n === 'number' ? `<span style="opacity:.7;font-size:.6em">第${L.n}課</span> ` : ''}${ruby(L.t)}</h1>${goal ? `<p class="muted" style="margin:0">🎯 ${esc(goal.x)}</p>` : ''}</div>
      <div class="tabs" style="margin-top:16px">${TABS.map(([k, n]) => `<a href="#/lesson/${p.b}/${p.n}?t=${k}" class="${k === tab ? 'on' : ''}">${n}</a>`).join('')}</div>
      <div id="lt"></div>
      <div class="row between" style="margin-top:30px">${prev ? `<a class="btn ghost" href="#/lesson/${p.b}/${prev.n}">← ${typeof prev.n === 'number' ? '第' + prev.n + '课' : esc(prev.t)}</a>` : '<span></span>'}<button class="btn matcha" id="ldone">${J.store.get('ldone', {})[lid(p.b, L.n)] ? '✓ 已学完' : '我学完这一课了'}</button>${next ? `<a class="btn ghost" href="#/lesson/${p.b}/${next.n}">${typeof next.n === 'number' ? '第' + next.n + '课' : esc(next.t)} →</a>` : '<span></span>'}</div>`;
    main.querySelector('#ldone').onclick = e => { J.store.up('ldone', {}, o => (o[lid(p.b, L.n)] = Date.now(), o)); J.store.up('lessons', {}, o => (o.done = Object.keys(J.store.get('ldone', {})).length, o)); e.target.textContent = '✓ 已学完'; J.toast('这一课完成！生词和句子会按复习计划再出现 🌱'); J.log({ m: 'lesson', id: lid(p.b, L.n), ok: true }); };
    const box = main.querySelector('#lt');
    (VIEWS[tab] || VIEWS.text)(box, L, p.b, d);
  }, { crumb: [['课文车站', '#/books']], tab: 'learn' });
  const VIEWS = {};
  J.lessonViews = VIEWS;
  /** 一课里所有可以朗读的句子（会话行、段落），带说话人和声音 */
  J.lessonLines = function (L, kinds = ['step', 'task', 'warm', 'other', 'tip']) {
    const out = [];
    // 会话行（d）只要不在生词、语法、练习栏目里都算课文（课本里「加油站」小框后面常接着下一段会话）；段落（ja）只取指定栏目
    for (const s of L.secs) { const textSec = !['vocab', 'grammar', 'ex'].includes(s.k); for (const b of s.b) if (b.s && b.s.length && ((b.t === 'd' && textSec) || (b.t === 'ja' && kinds.includes(s.k)))) out.push({ b, sec: s }); }
    return out;
  };

  /* ---------- 课文：点读 ---------- */
  const av = (sp, v) => `<span class="av" style="background:${AVC[v] || '#8a90a0'}" lang="ja">${esc((sp || '?').slice(0, 1))}</span>`;
  function lineHTML(b, i, opt = {}) {
    if (b.t === 'd') {
      const right = opt.right && opt.right(b);
      return `<div class="ln ${right ? 'r' : ''} ${opt.cls || ''}" data-i="${i}">${av(b.sp, b.v)}<div class="bub"><div class="sp" lang="ja">${esc(b.sp || '')}</div><div class="jt" lang="ja" data-say="${esc((b.s || []).join(''))}" data-v="${b.v || 'N'}">${ruby(b.f || b.x)}</div>${b.zh ? `<div class="zt">${esc(b.zh)} <span class="tiny muted">AI 参考译文</span></div>` : ''}</div></div>`;
    }
    if (b.t === 'ja') {
      const ss = b.s || [];
      return `<div class="para" lang="ja" data-i="${i}">${b.f && ss.length > 1 && !/\n/.test(b.f) ? splitRuby(b.f, ss).map((r, k) => `<span class="s" data-say="${esc(ss[k])}" data-v="${b.v || 'N'}">${ruby(r)}</span>`).join('') : `<span class="s" data-say="${esc(ss.join(''))}" data-v="${b.v || 'N'}">${ruby(b.f || b.x).replace(/\n/g, '<br>')}</span>`}${b.zh ? `<div class="zt" lang="zh-CN" style="font-size:14px;color:var(--ink-2);margin-top:8px;border-top:1px dashed var(--line);padding-top:8px">${esc(b.zh)} <span class="tiny muted">AI 参考译文</span></div>` : ''}</div>`;
    }
    if (b.t === 'zh') return `<p class="zhline">${esc(b.x)}</p>`;
    if (b.t === 'sh') return `<h4 style="margin:18px 0 8px">${esc(b.x)}</h4>`;
    if (b.t === 'q') return `<div class="qline" lang="ja">${b.n ? `<b>${esc(b.n)}</b> ` : ''}${ruby(b.x).replace(/\n/g, '<br>')}</div>`;
    if (b.t === 'img') return `<div class="src">🖼 插图：${esc(b.x)}</div>`;
    return '';
  }
  /** 把带注音的段落按句子切开（注音标记里不会有句号） */
  function splitRuby(f, ss) {
    const out = []; let rest = f;
    for (let k = 0; k < ss.length; k++) {
      if (k === ss.length - 1) { out.push(rest); break; }
      let acc = '', i = 0; const target = ss[k];
      while (i < rest.length && JA.plain(acc).length < target.length) { if (rest[i] === '{') { const j = rest.indexOf('}', i); acc += rest.slice(i, j + 1); i = j + 1; } else { acc += rest[i]; i++; } }
      out.push(acc); rest = rest.slice(i);
    }
    return out;
  }
  VIEWS.text = function (box, L, b) {
    const parts = [];
    let i = 0;
    for (const s of L.secs) {
      if (['vocab', 'grammar', 'ex'].includes(s.k)) continue;
      const tt = JA.plain(L.t || '').replace(/\s/g, '');
      const goalX = ((L.secs[0] && L.secs[0].b.find(x => x.t === 'zh')) || {}).x;
      const lines = s.b.filter(x => !(s.k === 'warm' && x.t === 'ja' && JA.plain(x.x || '').replace(/\s/g, '') === tt) && !(x.t === 'zh' && x.x === goalX)).map(x => lineHTML(x, i++, { right: y => Object.keys(L.voices || {}).indexOf(y.sp) % 2 === 1 })).join('');
      if (!lines.trim()) continue;
      const tag = SKIND[s.k] || ['', ''];
      parts.push(`<div class="block">${s.h ? `<h3 lang="ja">${tag[0] ? `<span class="tag">${tag[0]}</span>` : ''}${esc(s.h)}</h3>` : ''}<div class="dlg">${lines}</div></div>`);
    }
    box.innerHTML = `<div class="row between" style="margin-bottom:6px"><span class="small muted">点任意句子听朗读；右上角「注音」可以切换注音显示。</span><label class="chip"><input type="checkbox" id="zhsw" checked> 显示中文</label></div>${parts.join('') || '<div class="empty">这一课没有课文段落</div>'}`;
    box.querySelector('#zhsw').onchange = e => box.classList.toggle('zh-off', !e.target.checked);
  };
  /* ---------- 会话动画：一句一句出现并朗读 ---------- */
  VIEWS.play = function (box, L) {
    const lines = J.lessonLines(L, ['step', 'other']).filter(x => x.b.t === 'd' || x.b.t === 'ja');
    if (!lines.length) { box.innerHTML = '<div class="empty">这一课没有会话</div>'; return; }
    const names = Object.keys(L.voices || {});
    box.innerHTML = `<div class="row" style="margin-bottom:14px"><button class="btn shu" id="pl">▶ 播放</button><button class="btn ghost" id="ps">⏸ 暂停</button><label class="chip"><input type="checkbox" id="pzh"> 显示中文</label><span class="small muted">先只听不看中文，猜猜在说什么。</span></div>
      <div class="dlg zh-off" id="pd">${lines.map((x, i) => lineHTML(x.b, i, { cls: 'hidden', right: y => names.indexOf(y.sp) % 2 === 1 })).join('')}</div>`;
    let k = 0, run = false;
    const els = [...box.querySelectorAll('#pd > *')];
    const step = async () => {
      while (run && k < els.length && box.isConnected) {
        const el = els[k], x = lines[k].b; el.classList.remove('hidden'); el.classList.add('shown', 'on'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        for (const s of x.s) { if (!run) break; await J.say(s, { v: x.v }); }
        el.classList.remove('on'); k++; await J.sleep(350);
      }
      if (k >= els.length) { run = false; J.toast('播放完了。试试「角色扮演」吧！'); }
    };
    box.querySelector('#pl').onclick = () => { if (k >= els.length) { k = 0; els.forEach(e => { e.classList.add('hidden'); e.classList.remove('shown'); }); } if (!run) { run = true; step(); } };
    box.querySelector('#ps').onclick = () => { run = false; J.stopAudio(); };
    box.querySelector('#pzh').onchange = e => box.querySelector('#pd').classList.toggle('zh-off', !e.target.checked);
    J.onLeave(() => { run = false; });
  };

  /* ---------- 角色扮演：选一个角色，轮到你时台词模糊，你说完再看 ---------- */
  VIEWS.role = function (box, L) {
    const lines = J.lessonLines(L, ['step', 'other']).filter(x => x.b.t === 'd');
    const names = Object.keys(L.voices || {}).filter(n => lines.some(x => x.b.sp === n));
    if (names.length < 2) { box.innerHTML = '<div class="empty">这一课没有可以分角色的会话</div>'; return; }
    box.innerHTML = `<div class="card" style="margin-bottom:14px"><b>选你的角色：</b> ${names.map(n => `<button class="chip role-pick" data-n="${esc(n)}" lang="ja">${esc(n)}（${lines.filter(x => x.b.sp === n).length} 句）</button>`).join(' ')}
      <p class="small muted" style="margin:8px 0 0">轮到你时，台词是模糊的：先自己说（可以录音），再点「看台词」核对。其他角色由配音读。</p></div><div id="rr"></div>`;
    box.querySelectorAll('.role-pick').forEach(btn => btn.onclick = () => start(btn.dataset.n));
    function start(me) {
      box.querySelectorAll('.role-pick').forEach(b => b.classList.toggle('on', b.dataset.n === me));
      const rr = box.querySelector('#rr'); let k = 0, alive = true; J.onLeave(() => { alive = false; });
      rr.innerHTML = `<div class="dlg">${lines.map((x, i) => lineHTML(x.b, i, { cls: 'hidden' + (x.b.sp === me ? ' mine' : ''), right: y => y.sp === me })).join('')}</div>`;
      const els = [...rr.querySelectorAll('.ln')];
      const next = async () => {
        if (!alive || k >= els.length) { if (k >= els.length) { J.toast('演完了！换个角色再来一遍？'); J.store.up('cando', {}, o => (o.role = 1, o)); } return; }
        const el = els[k], x = lines[k].b; el.classList.remove('hidden'); el.classList.add('shown', 'on'); el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (x.sp === me) {
          const t = document.createElement('div'); t.className = 'tools'; t.innerHTML = `<button class="btn shu sm rec-btn">🎙 录音</button><button class="btn ghost sm rv">👀 看台词</button><button class="btn sm nx">下一句 →</button>`;
          el.querySelector('.bub').appendChild(t);
          J.recButton(t.querySelector('.rec-btn'), r => { if (r.url) { const a = new Audio(r.url); a.play(); } const ref = (J.F0 || {})[J.audioKey(x.s[0], x.v)] || (J.F0 || {})[J.audioKey(x.s[0], 'N')]; const sc = J.f0Score(ref, r.f0); if (sc != null) J.toast(`语调走势相似度 ${sc}`); });
          t.querySelector('.rv').onclick = () => { el.classList.add('reveal'); x.s.reduce((pr, s) => pr.then(() => J.say(s, { v: x.v })), Promise.resolve()); };
          t.querySelector('.nx').onclick = () => { el.classList.add('reveal'); t.remove(); el.classList.remove('on'); k++; next(); };
        } else {
          for (const s of x.s) { if (!alive) return; await J.say(s, { v: x.v }); }
          el.classList.remove('on'); k++; await J.sleep(300); next();
        }
      };
      next();
    }
  };
  /* ---------- 跟读：一句一句录音，和原声比音高走势 ---------- */
  VIEWS.shadow = function (box, L) {
    const sents = []; for (const { b } of J.lessonLines(L, ['step', 'other', 'task'])) for (const s of b.s) sents.push({ s, v: b.v || 'N', sp: b.sp });
    if (!sents.length) { box.innerHTML = '<div class="empty">没有可跟读的句子</div>'; return; }
    box.innerHTML = `<div class="tip ai" style="margin-bottom:14px">跟读（shadowing）：听一句 → 马上模仿着说 → 看自己的语调曲线（橙）和原声（蓝）走势像不像。慢速 🐢 适合第一遍。</div>
      <div class="stack">${sents.map((x, i) => `<div class="card" data-i="${i}"><div class="row between nowrap"><div lang="ja" style="font-size:19px;flex:1">${ruby(x.s)}</div><div class="row nowrap">${J.playBtn(x.s, x.v)}<button class="icon-btn" data-say="${esc(x.s)}" data-v="${x.v}" data-rate="0.7" title="慢速">🐢</button><button class="btn shu sm rec-btn">🎙</button></div></div><canvas class="f0 hide" style="height:100px;margin-top:10px"></canvas><div class="small muted sc"></div></div>`).join('')}</div>`;
    box.querySelectorAll('.card[data-i]').forEach(card => {
      const x = sents[+card.dataset.i], cv = card.querySelector('canvas');
      J.recButton(card.querySelector('.rec-btn'), r => {
        const ref = (J.F0 || {})[J.audioKey(x.s, x.v)] || [];
        cv.classList.remove('hide'); J.drawF0(cv, ref, r.f0);
        const sc = J.f0Score(ref, r.f0); card.querySelector('.sc').innerHTML = sc == null ? '没录清楚，再试一次' : `走势相似度 <b>${sc}</b>${r.url ? ` · <a href="#" class="replay">听自己</a>` : ''}`;
        const rp = card.querySelector('.replay'); if (rp) rp.onclick = e => { e.preventDefault(); new Audio(r.url).play(); };
        J.log({ m: 'shadow', id: 's:' + J.hash(x.s), d: 's', ok: sc >= 60, sc });
      });
    });
  };
  /* ---------- 听写 ---------- */
  VIEWS.dict = function (box, L, b) {
    const sents = []; for (const { b: x } of J.lessonLines(L, ['step', 'other'])) for (const s of x.s) if (s.length <= 40) sents.push({ s, v: x.v || 'N' });
    if (!sents.length) { box.innerHTML = '<div class="empty">没有可听写的句子</div>'; return; }
    const items = J.sample(sents, Math.min(8, sents.length)).map(x => ({ id: 'dict:' + J.hash(x.s), dim: 'l', kind: 'input', ask: '听写：把听到的句子写下来（假名就行，标点可以省）', say: x.s, v: x.v, slow: true, answer: x.s,
      check: v => JA.same(v, x.s) || JA.same(v, readingOf(x.s)), answerShow: x.s, ph: '用罗马字输入，汉字可以写成假名', hint: `一共 ${x.s.replace(/[、。！？]/g, '').length} 个字`, catOf: v => J.kanaErr(readingOf(x.s), v), why: `<span lang="ja">${ruby(x.s)}</span>` }));
    J.runQuiz(box, { items, back: location.hash.replace(/\?.*$/, '') + '?t=text', mod: 'dict', again: () => VIEWS.dict(box, L, b) });
  };
  /** 句子的读音：用课文里的注音（没有就原样） */
  function readingOf(s) { for (const k of Object.keys(J.LESSONS || {})) for (const L of J.LESSONS[k].lessons) for (const sec of L.secs) for (const b of sec.b) if (b.s && b.s.includes(s) && b.f) { const ss = b.s, parts = b.f && ss.length > 1 ? splitRuby(b.f, ss) : [b.f]; return JA.reading(parts[ss.indexOf(s)] || b.f); } return s; }
  J.readingOf = readingOf;

  /* ---------- 生词 ---------- */
  VIEWS.words = function (box, L, b) {
    const ws = []; for (const s of L.secs) if (s.k === 'vocab') for (const x of s.b) if (x.t === 'w' && x.kana) ws.push({ id: `w:${(x.kanji || x.kana).replace(/[【】［］]/g, '')}/${JA.toHira(x.kana)}`, ja: (x.kanji || x.kana).replace(/[【】［］]/g, ''), kana: x.kana.replace(/[⓪①②③④⑤⑥⑦⑧⑨*＊]/g, ''), acc: String(x.acc || '').replace(/[⓪①②③④⑤⑥⑦⑧⑨]/g, c => '⓪①②③④⑤⑥⑦⑧⑨'.indexOf(c)), pos: String(x.pos || '').replace(/[()（）]/g, ''), zh: x.zh || '' });
    if (!ws.length) { box.innerHTML = '<div class="empty">这一课没有生词表</div>'; return; }
    box.innerHTML = `<div class="row between" style="margin-bottom:12px"><span class="small muted">课本生词表 ${ws.length} 个词（声调数字按课本）。</span><a class="btn shu sm" href="#/words/${b}/${L.n}">去单词屋练习这一课 →</a></div><div class="wlist">${ws.map(w => J.wordRow(w, b)).join('')}</div>`;
  };
  /* ---------- 语法 ---------- */
  VIEWS.gram = function (box, L, b) {
    const pts = []; for (const s of L.secs) if (s.g) pts.push(...s.g);
    if (!pts.length) { box.innerHTML = '<div class="empty">这一课没有语法讲解</div>'; return; }
    box.innerHTML = `<div class="tip" style="margin-bottom:14px">学语法的顺序：先读课文原句（◆）→ 看例句找规律 → 读讲解核对 → 做题。例句的中文是课本自带的译文。</div>` + pts.map((g, gi) => `<div class="card block" style="margin-top:14px"><h3><span class="tag">${esc(g.n)}</span><span lang="ja">${esc(g.form)}</span></h3>
      ${g.key.map(k => `<div class="qline" lang="ja" style="border-color:var(--shu)">◆ <span data-say="${esc(k.s.join(''))}" style="cursor:pointer">${ruby(k.x)}</span> <span class="small muted">（课文原句）</span></div>`).join('')}
      ${g.note.length ? `<p class="small" style="color:var(--ink-2)">${g.note.map(esc).join('<br>')}</p>` : ''}
      ${g.table.length ? `<pre class="small" lang="ja" style="white-space:pre-wrap;background:var(--paper-2);padding:10px;border-radius:10px;font-family:var(--font-jas)">${esc(g.table.join('\n'))}</pre>` : ''}
      ${g.ex.map((e, i) => `<div class="row nowrap" style="padding:8px 0;border-bottom:1px dashed var(--line);align-items:flex-start">${J.playBtn(e.s.join(''))}<div><div lang="ja" style="font-size:18px">(${i + 1}) ${ruby(e.x)}</div><div class="small muted">${esc(e.zh)}${e.ai ? ' <span class="tiny">（AI 参考译文）</span>' : ''}</div></div></div>`).join('')}
      ${g.ex.some(e => e.pt && e.pt.some(x => x.length)) ? `<button class="btn ghost sm gq" data-g="${gi}" style="margin-top:10px">练一练：助词填空</button>` : ''}</div>`).join('');
    box.querySelectorAll('.gq').forEach(btn => btn.onclick = () => {
      const g = pts[+btn.dataset.g], sents = []; for (const e of g.ex) e.s.forEach((s, k) => sents.push({ s, pt: (e.pt || [])[k] || [] }));
      J.runQuiz(box, { items: J.particleItems(sents, 8), back: location.hash, mod: 'grammar', again: () => VIEWS.gram(box, L, b) });
    });
  };
  /* ---------- 练习：课本练习 + 程序生成的助词填空、语序排序 ---------- */
  const PSET = ['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'から', 'まで', 'も', 'の', 'や', 'より'];
  const PCAT = { は: 'wa_ga', が: 'wa_ga' };
  J.particleItems = function (sents, n) {
    const cand = []; for (const x of sents) for (const [pos, pt] of x.pt || []) cand.push({ s: x.s, pos, pt });
    return J.sample(cand, n).map(c => {
      const shown = c.s.slice(0, c.pos) + '<span class="chip shu" style="height:auto;padding:0 10px">？</span>' + c.s.slice(c.pos + c.pt.length);
      const foils = c.pt === 'は' ? ['が', 'を', 'も'] : c.pt === 'が' ? ['は', 'を', 'も'] : c.pt === 'に' ? ['で', 'へ', 'を'] : c.pt === 'で' ? ['に', 'を', 'へ'] : c.pt === 'を' ? ['が', 'に', 'で'] : J.sample(PSET.filter(p => p !== c.pt), 3);
      return { id: 'pt:' + c.pt, dim: 'r', kind: 'choice', ask: '填入合适的助词', prompt: `<div class="q-mid" lang="ja" style="font-size:24px">${shown}</div>`, options: J.shuffle([c.pt, ...foils]).map(p => ({ html: p, val: p, ja: true })), answer: c.pt,
        catOf: () => PCAT[c.pt] || 'particle', why: `原句：<span lang="ja">${esc(c.s)}</span>`, after: () => J.say(c.s) };
    });
  };
  /** 语序排序：按助词切成小块，打乱后让学生点着排回去 */
  function orderItem(x) {
    const cuts = [0]; for (const [pos, pt] of x.pt || []) cuts.push(pos + pt.length);
    cuts.push(x.s.length); const u = J.uniq(cuts).sort((a, b) => a - b);
    const chunks = []; for (let i = 0; i < u.length - 1; i++) { const c = x.s.slice(u[i], u[i + 1]); if (c.trim()) chunks.push(c); }
    if (chunks.length < 3 || chunks.length > 7) return null;
    return { s: x.s, chunks };
  }
  VIEWS.ex = function (box, L, b) {
    const qs = []; for (const s of L.secs) if (s.k === 'ex') for (const x of s.b) qs.push(lineHTML(x, 0));
    const sents = []; for (const { b: x } of J.lessonLines(L, ['step', 'other'])) (x.s || []).forEach((s, k) => sents.push({ s, pt: (x.pt || [])[k] || [] }));
    const orders = sents.map(orderItem).filter(Boolean);
    box.innerHTML = `<div class="grid g2"><button class="card hover mod c-fuji" id="exp"><div class="art">🧩</div><div><h3>助词填空</h3><p>从这一课的课文里出题：は/が、に/で/を……</p></div></button>
      <button class="card hover mod c-matcha" id="exo"><div class="art">🔀</div><div><h3>语序排序</h3><p>${orders.length} 个课文句子，打乱后排回去</p></div></button></div>
      ${qs.length ? `<div class="sec-title"><h2>课本练习</h2><span class="small muted">原书题目，答案请对照课本或问 AI 老师</span></div><div class="card">${qs.join('')}</div>` : ''}`;
    box.querySelector('#exp').onclick = () => J.runQuiz(box, { items: J.particleItems(sents, 10), back: location.hash, mod: 'particle', again: () => VIEWS.ex(box, L, b) });
    box.querySelector('#exo').onclick = () => orderRun(box, J.sample(orders, 6), () => VIEWS.ex(box, L, b));
  };
  function orderRun(box, list, back) {
    let i = 0, ok = 0;
    const step = () => {
      if (i >= list.length) { box.innerHTML = `<div class="q-card result"><div class="score">${ok}/${list.length}</div><p>日语的语序：主语 → … → 谓语（动词）放最后。</p><button class="btn" id="bk">回到练习</button></div>`; box.querySelector('#bk').onclick = back; return; }
      const it = list[i], pool = J.shuffle(it.chunks.map((c, k) => ({ c, k }))), picked = [];
      const draw = () => {
        box.innerHTML = `<div class="q-card"><div class="q-prompt">把词块按正确顺序点一遍（${i + 1}/${list.length}）</div><div class="para" lang="ja" style="min-height:64px">${picked.map(p => `<span class="chip on" style="font-size:18px;height:auto;padding:4px 12px;margin:3px">${esc(p.c)}</span>`).join('') || '<span class="muted small">点下面的词块</span>'}</div>
          <div class="row" style="justify-content:center;margin-top:14px">${pool.map((p, k) => `<button class="opt ja" lang="ja" data-k="${k}" style="min-height:48px;font-size:18px" ${picked.includes(p) ? 'disabled' : ''}>${esc(p.c)}</button>`).join('')}</div>
          <div class="row" style="justify-content:center;margin-top:14px"><button class="btn ghost sm" id="undo">↶ 撤回</button></div><div id="fb"></div></div>`;
        box.querySelectorAll('[data-k]').forEach(btn => btn.onclick = () => { picked.push(pool[+btn.dataset.k]); if (picked.length === pool.length) check(); else draw(); });
        box.querySelector('#undo').onclick = () => { picked.pop(); draw(); };
      };
      const check = () => {
        draw(); const right = picked.map(p => p.c).join('') === it.s;
        if (right) ok++;
        J.log({ m: 'order', id: 'ord:' + J.hash(it.s), ok: right, c: right ? undefined : 'particle' });
        box.querySelector('#fb').innerHTML = `<div class="fb ${right ? 'ok' : 'no'}"><span class="em">${right ? '⭕' : '❌'}</span><div><b>${right ? J.praise() : '顺序不对'}</b><div class="why" lang="ja">${esc(it.s)}</div></div></div><div class="conf"><button class="btn shu" id="nx">继续 →</button></div>`;
        J.say(it.s); box.querySelector('#nx').onclick = () => { i++; step(); };
      };
      draw();
    };
    step();
  }
})();
