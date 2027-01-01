/* 单词屋：按书、按课学单词。闪卡（先想后翻）、四项练习（认/听/拼/写）分开记忆，声调线，汉字字形提醒 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  J.book = id => (J.BOOKS || []).find(b => b.id === id);
  J.W = a => ({ id: a[0], ja: a[1], kana: a[2], acc: a[3], pos: a[4], zh: a[5], l: a[6], c: a[7], star: a[8], p: a[9], dict: a[10] });
  J.loadWords = b => J.need(`data/words-${b}.js`).then(() => J.opt('data/audio-words.js')).then(() => (J.WORDS[b] || []).map(J.W));
  J.loadKanji = () => J.need('data/kanji.js');
  const WBOOKS = ['c8n', 'c9', 'g1', 'g2', 'bj1', 'bj2', 'bj3', 'bj4', 'dc1', 'dc2'];
  const DIMS = { r: ['认', '看日文选意思'], l: ['听', '听声音选单词'], p: ['拼', '看中文打出假名'], w: ['写', '选出正确的汉字写法'] };
  /** 课的编号和名称 */
  function lessonKey(b, w) {
    if (b === 'dc1') return w.l;
    if (b === 'dc2') return w.l;
    const m = String(w.l).match(/\d+/); return m ? m[0] : '?';
  }
  function lessonName(b, k) {
    const bk = J.book(b) || {};
    if (b === 'dc1') return `第 ${k} 天`;
    if (b === 'dc2') return k.replace('标准日本语', '标日').replace('综合练习', '练习');
    const L = (bk.lessons || []).find(x => String(x.n) === String(k));
    return `第 ${k} 课` + (L ? ` · ${L.t}` : '');
  }
  J.lessonName = lessonName;
  function groupWords(b, ws) { const g = new Map(); for (const w of ws) { const k = lessonKey(b, w); if (!g.has(k)) g.set(k, []); g.get(k).push(w); } return g; }
  const prog = ws => { const n = ws.length; if (!n) return 0; return Math.round(ws.reduce((s, w) => s + J.level(w.id, ['r', 'l', 'p']), 0) / (n * 3) * 100); };

  J.route('/words', async () => {
    const cards = await Promise.all(WBOOKS.map(async b => { const ws = await J.loadWords(b).catch(() => []); return { b, ws, bk: J.book(b) }; }));
    return `<div class="ph"><div><div class="eyebrow">单词屋 · たんご</div><h1>单词：每个都要会认、会听、会说、会写</h1>
      <p class="lead">同一个词在不同课本里是同一个知识点，学过一次，换一本书也算数。复习按遗忘规律安排：快忘的时候才出现。</p></div></div>
      ${J.GROUPS.filter(g => cards.some(c => c.bk && c.bk.g === g)).map(g => `<div class="sec-title"><h2>${g}</h2></div><div class="grid g3">
        ${cards.filter(c => c.bk && c.bk.g === g && c.ws.length).map(c => { const p = prog(c.ws); return `<a class="card hover" href="#/words/${c.b}"><div class="row nowrap"><div class="ring" style="--p:${p}"><span>${p}%</span></div><div><h3 style="margin:0">${esc(c.bk.t)}</h3><div class="small muted">${c.ws.length} 个词 · ${groupWords(c.b, c.ws).size} ${c.b === 'dc1' ? '天' : '组'}</div></div></div></a>`; }).join('')}
      </div>`).join('')}`;
  }, { crumb: [['单词屋']], tab: 'learn' });

  J.route('/words/:b', async (p) => {
    const ws = await J.loadWords(p.b), bk = J.book(p.b), g = groupWords(p.b, ws);
    J.crumb([['单词屋', '#/words'], [bk.t]]);
    return `<div class="ph"><div><div class="eyebrow">${esc(bk.g)}</div><h1>${esc(bk.t)}</h1><p class="lead">${ws.length} 个词。选一课开始；也可以整本混着练。</p></div>
      <div class="row"><a class="btn ghost" href="#/words/${p.b}/all">整本词表</a><a class="btn shu" href="#/words/${p.b}/all/quiz?d=mix">整本混合练习</a></div></div>
      <div class="grid g3">${[...g.entries()].map(([k, list]) => { const pr = prog(list); return `<a class="card hover" href="#/words/${p.b}/${encodeURIComponent(k)}"><div class="row between nowrap"><div><h3 style="margin:0 0 4px" ${/[ぁ-ん]/.test(lessonName(p.b, k)) ? '' : ''}>${esc(lessonName(p.b, k))}</h3><div class="small muted">${list.length} 词</div></div><div class="ring" style="--p:${pr};width:46px;height:46px"><span>${pr}</span></div></div>
        <div class="small" lang="ja" style="margin-top:8px;color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${list.slice(0, 6).map(w => esc(w.ja)).join('・')}</div></a>`; }).join('')}</div>`;
  }, { crumb: [['单词屋', '#/words']], tab: 'learn' });

  async function listOf(b, l) { const ws = await J.loadWords(b); return l === 'all' ? ws : ws.filter(w => lessonKey(b, w) === l); }
  const posChip = w => w.pos ? `<span class="pos">${esc(w.pos)}</span>` : '';
  const clsChip = w => w.c && /^v/.test(w.c) ? `<span class="vtype ${w.c.slice(0, 2)}">${{ v1: '一类动词', v2: '二类动词', v3k: '三类动词', v3s: '三类动词' }[w.c] || ''}</span>` : w.c === 'a1' ? '<span class="vtype v1">一类形容词</span>' : w.c === 'a2' ? '<span class="vtype v2">二类形容词</span>' : '';
  J.wordRow = (w, b) => `<div class="wrow" data-wid="${esc(w.id)}">${J.playBtn(JA.hasKanji(w.ja) ? w.ja : w.kana)}
      <div>${J.wordHTML(w)}</div><div><div class="wz">${esc(w.zh)}</div><div class="wm">${posChip(w)}${clsChip(w)}${w.star ? '<span class="chip yamabuki" title="课程标准以外的词（课本里标 *）">拓展</span>' : ''}</div></div>
      <div class="row nowrap">${J.dots(J.level(w.id, ['r', 'l', 'p']))}${w.c && /^v[123]/.test(w.c) ? `<a class="icon-btn" title="看变形" href="#/conj/v/${encodeURIComponent(w.dict ? w.dict[0] : w.ja)}/${encodeURIComponent(w.dict ? w.dict[1] : w.kana)}/${w.c}">⚙️</a>` : ''}</div></div>`;
  J.route('/words/:b/:l', async (p) => {
    const ws = await listOf(p.b, p.l), bk = J.book(p.b), name = p.l === 'all' ? '整本词表' : lessonName(p.b, p.l);
    J.crumb([['单词屋', '#/words'], [bk.t, '#/words/' + p.b], [name]]);
    const base = `#/words/${p.b}/${encodeURIComponent(p.l)}`;
    return `<div class="ph"><div><div class="eyebrow">${esc(bk.t)}</div><h1>${esc(name)}</h1><p class="lead">${ws.length} 个词。建议顺序：先「闪卡」想一想，再做四项练习；假名上方的横线表示读高音，竖线表示从这里降下来。</p></div></div>
      <div class="grid g4" style="margin-bottom:20px">
        <a class="card hover mod c-matcha" href="${base}/study"><div class="art">🃏</div><div><h3>闪卡</h3><p>先想意思再翻面</p></div></a>
        ${Object.entries(DIMS).map(([d, [n, t]]) => `<a class="card hover mod" href="${base}/quiz?d=${d}"><div class="art">${{ r: '👀', l: '🎧', p: '⌨️', w: '✍️' }[d]}</div><div><h3>${n}</h3><p>${t}</p></div></a>`).join('')}
        <a class="card hover mod c-shu" href="${base}/quiz?d=mix"><div class="art">🎲</div><div><h3>混合</h3><p>四项随机混着练</p></div></a>
      </div>
      <div class="row between" style="margin-bottom:10px"><div class="seg" id="wfilter"><button class="on" data-f="all">全部</button><button data-f="new">没学过</button><button data-f="weak">不熟</button></div><button class="btn ghost sm" id="playall">▶ 连续朗读</button></div>
      <div class="wlist" id="wl">${ws.map(w => J.wordRow(w, p.b)).join('')}</div>`;
  }, { crumb: [['单词屋', '#/words']], tab: 'learn' });
  document.addEventListener('click', async e => {
    const f = e.target.closest('#wfilter [data-f]');
    if (f) { J.$$('#wfilter button').forEach(b => b.classList.toggle('on', b === f)); J.$$('#wl .wrow').forEach(r => { const lv = J.level(r.dataset.wid, ['r', 'l', 'p']); r.classList.toggle('hide', f.dataset.f === 'new' ? lv > 0 : f.dataset.f === 'weak' ? !(lv > 0 && lv < 2) : false); }); }
    if (e.target.closest('#playall')) {
      const btn = e.target.closest('#playall'); if (btn.dataset.on) { btn.dataset.on = ''; J.stopAudio(); btn.textContent = '▶ 连续朗读'; return; }
      btn.dataset.on = 1; btn.textContent = '■ 停止';
      for (const r of J.$$('#wl .wrow:not(.hide)')) { if (!btn.dataset.on || !btn.isConnected) break; r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.style.borderColor = 'var(--shu)'; await J.say(r.querySelector('[data-say]').dataset.say); r.style.borderColor = ''; await J.sleep(500); }
      btn.dataset.on = ''; btn.textContent = '▶ 连续朗读';
    }
  });

  /* ---------- 闪卡：先回想，再翻面自评 ---------- */
  J.route('/words/:b/:l/study', async (p, main) => {
    let ws = await listOf(p.b, p.l); const back = `#/words/${p.b}/${encodeURIComponent(p.l)}`;
    const now = Date.now();
    ws = ws.slice().sort((a, b) => { const ca = J.fsrs.card(a.id, 'r'), cb = J.fsrs.card(b.id, 'r'); return (ca ? ca.due : 0) - (cb ? cb.due : 0); }).filter(w => { const c = J.fsrs.card(w.id, 'r'); return !c || c.due <= now + 864e5; }).slice(0, 20);
    if (!ws.length) return `<div class="empty"><span class="big">🌿</span>这一课的词都还记得，暂时不用复习。<br><a href="${back}">回到词表</a> · <a href="${back}/quiz?d=mix">做一组混合练习</a></div>`;
    await J.loadKanji().catch(() => 0);
    let i = 0;
    const show = () => {
      if (i >= ws.length) { main.innerHTML = `<div class="quiz"><div class="q-card result"><div class="score">🃏 ${ws.length}</div><p>翻完 ${ws.length} 张。现在去做练习，检验一下是不是真的记住了。</p><div class="row" style="justify-content:center"><a class="btn shu" href="${back}/quiz?d=mix">混合练习</a><a class="btn ghost" href="${back}">回到词表</a></div></div></div>`; return; }
      const w = ws[i], say = JA.hasKanji(w.ja) ? w.ja : w.kana;
      const forms = [...w.ja].filter(c => J.KFORMS && J.KFORMS[c]).map(c => `<span lang="ja">${c}</span>≠${J.KFORMS[c]}`);
      main.innerHTML = `<div class="quiz"><div class="q-head"><a class="icon-btn" href="${back}">✕</a><div class="bar"><i style="width:${J.pct(i, ws.length)}%"></i></div><span class="small muted">${i + 1}/${ws.length}</span></div>
        <div class="flash" id="fc"><div class="inner"><div class="face"><div class="small muted">想一想：什么意思？怎么读？</div><div lang="ja" style="font:600 clamp(40px,9vw,64px)/1.3 var(--font-ja)">${esc(w.ja)}</div><span class="hint">点一下翻面 · 空格键</span></div>
        <div class="face back">${J.wordHTML(w, { big: true })}<div style="font-size:22px">${esc(w.zh)}</div><div class="row" style="justify-content:center">${posChip(w)}${clsChip(w)}</div>${forms.length ? `<div class="tip" style="font-size:13px">字形：${forms.join('　')}（日本字形，别写成简体）</div>` : ''}${J.playBtn(say)}</div></div></div>
        <div class="grade4 hide" id="g4"><button class="g1" data-g="1">忘了<small>10 分钟后</small></button><button class="g2" data-g="2">吃力<small>很快再见</small></button><button class="g3" data-g="3">记得<small>过几天</small></button><button class="g4" data-g="4">太简单<small>隔久一点</small></button></div></div>`;
      const fc = main.querySelector('#fc'), g4 = main.querySelector('#g4');
      const flip = () => { if (fc.classList.contains('flip')) return; fc.classList.add('flip'); g4.classList.remove('hide'); J.say(say); };
      fc.onclick = e => { if (!e.target.closest('[data-say]')) flip(); };
      g4.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = +b.dataset.g; J.fsrs.grade(w.id, 'r', g); J.log({ m: 'words', id: w.id, d: 'r', ok: g > 1, self: 1 }); i++; show(); };
      main._flip = flip;
    };
    const key = e => { if (!main.isConnected) return; if (e.key === ' ' && main._flip) { e.preventDefault(); main._flip(); } else if (/^[1-4]$/.test(e.key)) { const b = main.querySelector(`#g4:not(.hide) [data-g="${e.key}"]`); if (b) b.click(); } };
    addEventListener('keydown', key); J.onLeave(() => removeEventListener('keydown', key));
    show();
  }, { crumb: [['单词屋', '#/words'], ['闪卡']], tab: 'learn' });

  /* ---------- 四项练习 ---------- */
  /** 拼写错误归类：长音、促音、清浊、拗音、拨音 */
  J.kanaErr = function (want, got) {
    want = JA.norm(want); got = JA.norm(got || '');
    if (!got) return 'meaning';
    const strip = s => s.replace(/[うーい]/g, '');
    if (want.replace(/っ/g, '') === got.replace(/っ/g, '')) return 'sokuon';
    if (want.replace(/ー/g, '') === got.replace(/ー/g, '') || strip(want) === strip(got)) return 'long';
    const unv = s => s.replace(/[がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ]/g, c => String.fromCharCode(c.charCodeAt(0) - (/[ぱぴぷぺぽ]/.test(c) ? 2 : 1)));
    if (unv(want) === unv(got)) return 'voicing';
    const big = s => s.replace(/[ゃゅょ]/g, c => String.fromCharCode(c.charCodeAt(0) + 1));
    if (big(want) === big(got)) return 'yoon';
    if (want.replace(/ん/g, '') === got.replace(/ん/g, '')) return 'hatsuon';
    return 'meaning';
  };
  /** 汉字写法干扰项：把字换成中文简体字形、换成同音字 */
  function kanjiFoils(w, pool) {
    const out = new Set();
    const simp = [...w.ja].map(c => (J.KFORMS && J.KFORMS[c]) || c).join(''); if (simp !== w.ja) out.add(simp);
    for (const x of J.shuffle(pool)) { if (x.ja !== w.ja && JA.hasKanji(x.ja) && x.ja.length === w.ja.length && (x.kana === w.kana || x.ja[0] === w.ja[0] || x.ja.slice(-1) === w.ja.slice(-1))) out.add(x.ja); if (out.size >= 5) break; }
    for (const x of J.shuffle(pool)) { if (out.size >= 3) break; if (x.ja !== w.ja && JA.hasKanji(x.ja)) out.add(x.ja); }
    return [...out].filter(x => x !== w.ja).slice(0, 3);
  }
  J.wordItems = function (ws, pool, d) {
    return ws.map(w => {
      const dim = d === 'mix' ? J.pick(JA.hasKanji(w.ja) ? ['r', 'l', 'p', 'w'] : ['r', 'l', 'p']) : (d === 'w' && !JA.hasKanji(w.ja) ? 'r' : d);
      const say = JA.hasKanji(w.ja) ? w.ja : w.kana, others = pool.filter(x => x.id !== w.id);
      const back = `<div class="row" style="justify-content:center;gap:14px;margin-top:6px">${J.wordHTML(w)}<span>${esc(w.zh)}</span></div>`;
      if (dim === 'r') return { id: w.id, dim, kind: 'choice', ask: '这个词是什么意思？', prompt: `<div class="q-mid" lang="ja">${J.wordRuby(w)}</div>`, options: J.makeOpts(w, others, 4, x => x.zh).map(x => ({ html: esc(x.zh), val: x.zh })), answer: w.zh, cat: 'meaning', after: () => J.say(say), why: back };
      if (dim === 'l') {
        const near = others.filter(x => x.kana.length === w.kana.length || x.kana[0] === w.kana[0]);
        return { id: w.id, dim, kind: 'choice', ask: '听一听，是哪个词？', say, slow: true, options: J.makeOpts(w, near.length >= 3 ? near : others, 4, x => x.kana).map(x => ({ html: esc(x.ja || x.kana), val: x.kana, ja: true })), answer: w.kana, noRt: 1, catOf: v => J.kanaErr(w.kana, v), why: back };
      }
      if (dim === 'p') return { id: w.id, dim, kind: 'input', ask: `用日语怎么说？（输入假名或汉字）`, prompt: `<div class="q-mid">${esc(w.zh)}</div>${w.pos ? `<div class="small muted">${esc(w.pos)}</div>` : ''}`, answer: w.kana, accept: [w.ja], answerShow: w.ja === w.kana ? w.kana : `${w.ja}（${w.kana}）`, hint: `${w.kana.length} 个假名，开头是「${w.kana[0]}」`, catOf: v => J.kanaErr(w.kana, v), after: () => J.say(say), why: back };
      const foils = kanjiFoils(w, pool);
      return { id: w.id, dim: 'w', kind: 'choice', ask: '哪个是正确的日语写法？', prompt: `<div class="q-mid" lang="ja">${esc(w.kana)}</div><div class="muted">${esc(w.zh)}</div>`, options: J.shuffle([w.ja, ...foils]).map(x => ({ html: esc(x), val: x, ja: true })), answer: w.ja,
        catOf: v => [...v].some(c => Object.values(J.KFORMS || {}).includes(c)) ? 'kanji_form' : 'meaning', after: () => J.say(say), why: back };
    });
  };
  J.route('/words/:b/:l/quiz', async (p, main) => {
    const ws = await listOf(p.b, p.l), all = await J.loadWords(p.b), d = p.q.d || 'mix';
    if (d === 'w' || d === 'mix') await J.loadKanji().catch(() => 0);
    const now = Date.now(), dd = d === 'mix' ? 'r' : d;
    const ordered = ws.slice().sort((a, b) => { const ca = J.fsrs.card(a.id, dd), cb = J.fsrs.card(b.id, dd); return (ca ? ca.due : now - 1) - (cb ? cb.due : now - 1); });
    const pick = J.shuffle(ordered.slice(0, Math.max(12, Math.ceil(ws.length / 2)))).slice(0, 12);
    const back = `#/words/${p.b}/${encodeURIComponent(p.l)}`;
    J.runQuiz(main, { items: J.wordItems(pick, all, d), back, mod: 'words', again: () => J.render() });
  }, { crumb: [['单词屋', '#/words'], ['练习']], tab: 'learn' });
})();
