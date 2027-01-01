/* 高考备考：语法填空解题器（《语法填空做题技巧》）、听力数字时间日期量词（《考前冲刺讲义》）、冲刺讲义全文、历年真题（新东方两本） */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, ruby = s => JA.ruby(s || '', esc);
  J.route('/exam', async () => {
    await J.opt('data/exam.js');
    const E = J.EXAM || {};
    return `<div class="ph"><div><div class="eyebrow">高考备考 · しけん</div><h1>高考日语：会做题，更要知道为什么</h1>
      <p class="lead">高考日语（满分 150）：听力 30、日语知识运用 40、阅读理解 50、写作 30。这里把四份高考资料变成可以练的工具。</p></div></div>
      <div class="grid g2">
        <a class="card hover mod c-shu" href="#/exam/tk"><div class="art">🧭</div><div><h3>语法填空解题器</h3><p>横线后面是名词？动词？句号？按《语法填空做题技巧》一步步判断该填什么形式，程序出题无限练</p></div></a>
        <a class="card hover mod c-ai" href="#/exam/num"><div class="art">🔢</div><div><h3>听力：数字·时间·日期·量词</h3><p>《考前冲刺讲义》听力部分的必考读法：よじ、ここのか、さんびゃく、いっぽん……</p></div></a>
        <a class="card hover mod c-yamabuki" href="#/exam/jy"><div class="art">📘</div><div><h3>考前冲刺讲义</h3><p>全文整理：听力、语法、阅读要点${E.jy ? `（${E.jy.length} 页）` : ''}</p></div></a>
        ${J.has('data/gkgrammar.js') ? `<a class="card hover mod c-sakura" href="#/gk"><div class="art">📅</div><div><h3>高考语法讲解</h3><p>《30 天搞定》303 个语法点 +《思维导图全解》45 张导图、112 个句型；学完一天做当天真题</p></div></a>` : ''}
        <a class="card hover mod c-fuji" href="#/exam/real"><div class="art">📝</div><div><h3>历年真题与模拟题</h3><p>来自《高考日语语法思维导图全解》《30 天搞定高考日语语法》${E.real ? `：${E.real.length} 道` : ''}；计时，错题进复习</p></div></a>
        <a class="card hover mod c-matcha" href="#/write"><div class="art">✉️</div><div><h3>写作</h3><p>三句话小作文、大作文模板，原稿纸练写，AI 按评分标准点评</p></div></a>
        <a class="card hover mod" href="#/conj/drill?f=mix"><div class="art">⚙️</div><div><h3>变形速练</h3><p>语法填空的一半是变形</p></div></a>
      </div>`;
  }, { crumb: [['高考备考']], tab: 'learn' });

  /* ---------- 语法填空解题器：依据《语法填空做题技巧》 ---------- */
  const TK = [
    ['n', '横线后面是名词', '修饰名词：一类形容词直接接；二类形容词＋な；动词用简体（辞书形/た形/ない形）', ['面白い（面白い）映画', '有名な（有名）映画']],
    ['adj2', '两个形容词一起修饰名词', '前一个用中顿：一类 い→くて；二类 ＋で', ['おもしろくて（面白い）有名な本', '有名で（有名）面白い本']],
    ['v', '横线后面是动词', '形容词变副词：一类 い→く（いい→よく）；二类 ＋に', ['早く（早い）起きました', 'きれいに（綺麗）描きます']],
    ['part', '横线后面是助词（が、を……）', '形容词变名词：い→さ、二类＋さ', ['面白さ（面白い）が分かりました', '親切さ（親切）を知っています']],
    ['sou', '横线后面是「そうです」（样态）', '去い＋そう；いい→よさそう，ない→なさそう；二类直接接', ['よさ（いい）そうです', '面白（面白い）そうです']],
    ['comma', '横线后面是逗号「、」', '中顿：动词用て形或ます形去ます，前后都是动词', ['朝起きて、顔を洗います']],
    ['period', '横线后面是句号「。」', '看全文文体：别的句子是「ます」体就用ます形，是简体就用简体；再看时态和肯定否定', ['動きます／動きません／動きました', '動く／動かない／動いた']],
    ['pattern', '横线后面是固定句型', '句型决定形式：た形（～たほうがいい、～た後で、～たり）；ない形（～ないでください、～なければなりません）；意志形（～ようと思う）；ば形（～ば～ほど）；ます形去ます（～方、～たい、～やすい、～始める）', ['早く寝たほうがいいです', '忘れないでください', '行こうと思います']],
  ];
  J.route('/exam/tk', async () => {
    const steps = TK.map(([id, n, rule, ex]) => `<details class="card" style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;font-size:16px">${n}</summary><p style="margin:10px 0">${esc(rule)}</p>${ex.map(e => `<div class="qline" lang="ja">${esc(e)}</div>`).join('')}</details>`).join('');
    return `<div class="ph"><div><div class="eyebrow">《语法填空做题技巧》</div><h1>语法填空：先看横线后面是什么</h1><p class="lead">题目给的是原形（括号里），要你变成正确的形式。判断顺序：① 横线后面紧跟着什么 → ② 选对应的规则 → ③ 再注意时态、肯定否定和文体。</p></div><div class="row"><a class="btn shu lg" href="#/exam/tk/q">开始练习</a><a class="btn ghost" href="books/gk-tk/index.html">原资料</a></div></div>${steps}`;
  }, { crumb: [['高考备考', '#/exam'], ['语法填空']], tab: 'learn' });
  J.route('/exam/tk/q', async (p, main) => {
    const vs = await J.conjVerbs(), adj = [];
    for (const b of ['c8n', 'c9', 'g1', 'bj1']) for (const w of await J.loadWords(b).catch(() => [])) if ((w.c === 'a1' && /い$/.test(w.kana) && !/[～〜（(]/.test(w.ja)) || (w.c === 'a2' && !/[～〜（(]/.test(w.ja))) adj.push({ s: w.ja, k: w.kana, c: w.c, zh: w.zh });
    const A = J.uniq(adj.map(a => a.s)).map(s => adj.find(a => a.s === s));
    const V = vs.filter(v => v.b === 'dc2' || /他/.test(v.pos || ''));
    const T = [
      () => { const a = J.pick(A); const r = JA.aconj(a, 'mod'); return ['n', a, `${'（　）'}もの`, r, '修饰名词']; },
      () => { const a = J.pick(A); return ['v', a, '（　）なりました', JA.aconj(a, 'adv'), '后面是动词「なる」→ 副词形']; },
      () => { const a = J.pick(A); return ['part', a, '（　）が分かりました', JA.aconj(a, 'noun'), '后面是助词 → 名词形（さ）']; },
      () => { const a = J.pick(A); return ['sou', a, '（　）そうです', { s: JA.aconj(a, 'sou').s.replace(/そう$/, ''), k: JA.aconj(a, 'sou').k.replace(/そう$/, '') }, '样态「そうです」']; },
      () => { const v = J.pick(V); return ['pattern', v, '（　）ほうがいいです', JA.conj(v, 'ta'), '「～たほうがいい」→ た形']; },
      () => { const v = J.pick(V); return ['pattern', v, '（　）でください', { s: JA.conj(v, 'nai').s, k: JA.conj(v, 'nai').k }, '「～ないでください」→ ない形']; },
      () => { const v = J.pick(V); const r = JA.conj(v, 'vol'); return r ? ['pattern', v, '（　）と思います', r, '「～ようと思う」→ 意志形'] : null; },
      () => { const v = J.pick(V); return ['pattern', v, '（　）たいです', { s: JA.conj(v, 'tai').s.replace(/たい$/, ''), k: JA.conj(v, 'tai').k.replace(/たい$/, '') }, '「～たい」→ ます形去ます']; },
      () => { const v = J.pick(V); return ['comma', v, '（　）、それから…', JA.conj(v, 'te'), '后面是逗号 → 中顿（て形）']; },
    ];
    const items = [];
    for (let i = 0; i < 12 && items.length < 12; i++) { const r = J.pick(T)(); if (!r || !r[3]) { i--; continue; } const [kind, w, frame, ans, why] = r;
      items.push({ id: 'tk:' + kind, dim: 'r', kind: 'input', ask: `把（${esc(w.s)}）变成合适的形式填进去`, prompt: `<div class="q-mid" lang="ja">${esc(frame)}</div><div class="small muted">原形：<span lang="ja">${esc(w.s)}</span>（${esc(w.zh || '')}）</div>`, answer: ans.s, accept: [ans.k], answerShow: ans.s, cat: 'conj', why: `${esc(why)}。${esc((TK.find(t => t[0] === kind) || [, , ''])[2])}`, after: () => J.say(frame.replace('（　）', ans.s)) }); }
    J.runQuiz(main, { items, back: '#/exam/tk', mod: 'exam', again: () => J.render() });
  }, { crumb: [['高考备考', '#/exam'], ['语法填空练习']], tab: 'learn' });

  /* ---------- 听力：数字时间日期量词 ---------- */
  const NK = { num: ['数字', '🔢'], time: ['时间', '⏰'], date: ['日期', '📅'], month: ['月份', '🗓️'], week: ['星期', '📆'], people: ['人数', '👥'], ctr: ['量词', '🍡'] };
  J.route('/exam/num', async () => {
    await J.need('js/numbers.js', 'data/numbers-items.js'); await J.opt('data/audio-numbers.js');
    const C = NUM.COUNTERS;
    return `<div class="ph"><div><div class="eyebrow">《考前冲刺讲义》· 听力</div><h1>数字、时间、日期、量词</h1><p class="lead">听力题里最常考、也最容易听错的读法。红色的是特殊读音：促音（いっ）、浊音（さんびゃく）、半浊音（ろっぴゃく）和训读（ついたち、ふつか）。</p></div></div>
      <div class="grid g4">${Object.entries(NK).map(([k, [n, ic]]) => `<a class="card hover mod" href="#/exam/num/q?k=${k}"><div class="art">${ic}</div><div><h3>${n}</h3><p>听音选答案</p></div></a>`).join('')}</div>
      <div class="sec-title"><h2>日期（1～10 日、14、20、24 日是特殊读法）</h2></div>
      <div class="grid g6">${Array.from({ length: 31 }, (_, i) => i + 1).map(d => { const r = NUM.date(d), sp = !/にち$/.test(r); return `<button class="card flat hover" data-say="${r}" style="text-align:center;padding:10px"><b>${d} 日</b><div lang="ja" style="color:${sp ? 'var(--shu)' : 'var(--ink-2)'}">${r}</div></button>`; }).join('')}</div>
      <div class="sec-title"><h2>量词 1～10</h2></div>
      <div class="tablewrap"><table class="ctable"><tr><th>量词</th>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<th>${n}</th>`).join('')}</tr>${Object.entries(C).map(([c, [d, rs]]) => `<tr><th lang="ja" title="${esc(d)}" style="font-size:18px">${c}<div class="tiny muted" lang="zh-CN">${esc(d.split('（')[0])}</div></th>${rs.map(r => `<td lang="ja" data-say="${r}" style="cursor:pointer;${/っ|ぴ|ぽ|ぱ|ぼ|ば|び|が/.test(r) ? 'color:var(--shu)' : ''}">${r}</td>`).join('')}</tr>`).join('')}</table></div>`;
  }, { crumb: [['高考备考', '#/exam'], ['听力数字']], tab: 'learn' });
  J.route('/exam/num/q', async (p, main) => {
    await J.need('js/numbers.js', 'data/numbers-items.js'); await J.opt('data/audio-numbers.js');
    const k = p.q.k || 'num', pool = J.NUMITEMS.filter(x => k === 'ctr' ? x[0].startsWith('ctr:') : x[0] === k);
    const items = J.sample(pool, 10).map((x, i) => {
      const same = pool.filter(y => y !== x && (k !== 'ctr' || y[0] === x[0] || y[1] === x[1]));
      return { id: 'num:' + x[0], dim: 'l', kind: 'choice', ask: '听一听，是哪一个？', say: x[2], v: i % 2 ? 'K' : 'N', options: J.makeOpts(x, same, 4, y => y[3]).map(y => ({ html: esc(y[3]), val: y[3], ja: true })), answer: x[3], cat: 'voicing', why: `<b lang="ja">${esc(x[3])}</b> 读 <span lang="ja">${esc(x[2])}</span>` };
    });
    J.runQuiz(main, { items, back: '#/exam/num', mod: 'exam', again: () => J.render() });
  }, { crumb: [['高考备考', '#/exam'], ['听力练习']], tab: 'learn' });

  /* ---------- 冲刺讲义、真题（数据由 tools/build_exam.py 生成） ---------- */
  J.route('/exam/jy', async () => {
    await J.opt('data/exam.js');
    const E = J.EXAM || {};
    if (!E.jy) return `<div class="empty"><span class="big">📘</span>讲义整理中。先看 <a href="books/gk-jy/index.html">原资料</a>。</div>`;
    return `<div class="ph"><div><div class="eyebrow">高考日语考前冲刺讲义</div><h1>冲刺讲义</h1><p class="lead">原资料逐页整理（日文保留注音）。点日文句子可以听。</p></div><a class="btn ghost" href="books/gk-jy/index.html">原资料</a></div>
      ${E.jy.map(pg => `<div class="card" style="margin-bottom:12px"><div class="small muted">第 ${pg.p} 页</div>${pg.b.map(b => b.t === 'h' ? `<h3>${esc(b.x)}</h3>` : `<div class="${/[\u3040-\u30ff]/.test(b.x) ? 'qline' : 'zhline'}" ${/[\u3040-\u30ff]/.test(b.x) ? `lang="ja" data-say="${esc(JA.plain(b.x).slice(0, 200))}"` : ''}>${ruby(b.x).replace(/\n/g, '<br>').replace(/｜/g, '<span class="muted"> ｜ </span>')}</div>`).join('')}</div>`).join('')}`;
  }, { crumb: [['高考备考', '#/exam'], ['冲刺讲义']], tab: 'learn' });
  J.route('/exam/real', async (p, main) => {
    await J.opt('data/exam.js');
    const R = (J.EXAM || {}).real || [];
    if (!R.length) return `<div class="empty"><span class="big">📝</span>真题整理中。可以先看原书：<a href="books/gk-yf1/index.html">思维导图全解</a> · <a href="books/gk-yf2/index.html">30 天搞定</a></div>`;
    const topics = J.uniq(R.map(q => q.src));
    if (!p.q.go) {
      const by = {}; for (const q of R) by[q.src] = (by[q.src] || 0) + 1;
      const wrong = J.store.get('log', []).filter(r => r.m === 'exam' && r.id && r.id.startsWith('rq:') && !r.ok).length;
      return `<div class="ph"><div><div class="eyebrow">历年真题与模拟题</div><h1>${R.length} 道选择题</h1><p class="lead">来自《高考日语语法思维导图全解》（按语法分类的历年真题）和《30 天搞定高考日语语法》（每天一组真题与模拟题）。题目从扫描页逐字转写，答案对照两本书书末的「参考答案」，按题号逐组核对过（抽查 80 题，答案键与独立解题一致 77 题，另外 3 题复核后答案键正确）。</p></div>
        <div class="row"><a class="btn shu lg" href="#/exam/real?go=1">随机 15 题（限时 10 分钟）</a>${wrong ? `<a class="btn ghost" href="#/review">错题去复习</a>` : ''}</div></div>
        ${['思维导图全解', '30天搞定'].map(bk => `<div class="sec-title"><h2>${bk === '30天搞定' ? '30 天搞定高考日语语法' : '高考日语语法思维导图全解'}</h2></div><div class="row">${topics.filter(t => t.startsWith(bk)).map(t => `<a class="chip" href="#/exam/real?go=1&t=${encodeURIComponent(t)}">${esc(t.split(' · ')[1] || t)} <span class="muted">${by[t]}</span></a>`).join('')}</div>`).join('')}`;
    }
    const pool = R.filter(q => !p.q.t || q.src === p.q.t), t0 = Date.now();
    const items = J.sample(pool, Math.min(15, pool.length)).map(q => ({ id: 'rq:' + q.id, dim: 'r', kind: 'choice', ask: `${q.y ? q.y + ' 年 · ' : ''}${esc(q.src)}`, prompt: `<div class="q-mid" lang="ja" style="font-size:21px;text-align:left;line-height:1.9">${ruby(q.q).replace(/\n/g, '<br>')}</div>`,
      options: q.o.map((o, i) => ({ html: `${'ABCD'[i]}. ${ruby(o)}`, val: 'ABCD'[i], ja: true })), answer: q.a, cat: q.c || 'particle', why: `答案：<b>${q.a}. <span lang="ja">${ruby(q.o['ABCD'.indexOf(q.a)])}</span></b>（原书第 ${q.p} 页）<br><a href="#" data-ai-ask="${esc(`请用中文讲解这道高考日语题为什么选${q.a}，其他选项为什么不对：${JA.plain(q.q)} A.${q.o[0]} B.${q.o[1]} C.${q.o[2]} D.${q.o[3]}`)}">🤖 请 AI 老师讲讲为什么</a>` }));
    J.runQuiz(main, { items, back: '#/exam/real', mod: 'exam', noRequeue: true, again: () => J.render(), onDone: () => J.toast(`用时 ${Math.max(1, Math.round((Date.now() - t0) / 60000))} 分钟`) });
  }, { crumb: [['高考备考', '#/exam'], ['真题']], tab: 'learn' });
})();
