/* 汉字神社：中日字形对照、同形异义词、从普通话推音读的规律、日本笔顺、汉字详情 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  // 同形异义词：[写法, 读音, 日语意思, 中文里这个词的意思]
  const FF = [
    ['手紙', 'てがみ', '信', '手纸（厕纸）'], ['勉強', 'べんきょう', '学习', '勉强'], ['大家', 'おおや', '房东', '大家（所有人）'], ['丈夫', 'じょうぶ', '结实；身体好', '丈夫（配偶）'],
    ['新聞', 'しんぶん', '报纸', '新闻'], ['汽車', 'きしゃ', '（蒸汽）火车', '汽车'], ['愛人', 'あいじん', '情人（婚外）', '爱人（配偶）'], ['床', 'ゆか', '地板', '床（睡觉的）'],
    ['走る', 'はしる', '跑', '走（步行）'], ['工夫', 'くふう', '想办法、下功夫', '工夫（时间）'], ['留守', 'るす', '不在家', '留守（留下看守）'], ['迷惑', 'めいわく', '麻烦、打扰', '迷惑（困惑）'],
    ['怪我', 'けが', '受伤', '（字面）怪我'], ['泥棒', 'どろぼう', '小偷', '（字面）泥棍子'], ['娘', 'むすめ', '女儿', '娘（妈妈）'], ['老婆', 'ろうば', '老太太', '老婆（妻子）'],
    ['人間', 'にんげん', '人；人类', '人间（世间）'], ['告訴', 'こくそ', '（法律）控告', '告诉'], ['階段', 'かいだん', '楼梯', '阶段'], ['机', 'つくえ', '书桌', '机器的「机」'],
    ['野菜', 'やさい', '蔬菜', '野菜（野生的菜）'], ['検討', 'けんとう', '研究、商讨', '检讨（自我批评）'], ['結束', 'けっそく', '团结', '结束'], ['用意', 'ようい', '准备', '用意（意图）'],
    ['心中', 'しんじゅう', '殉情', '心中（心里）'], ['皮肉', 'ひにく', '讽刺、挖苦', '皮肉（皮和肉）'], ['大丈夫', 'だいじょうぶ', '没关系、不要紧', '大丈夫（男子汉）'], ['高校', 'こうこう', '高中', '高校（大学）'],
    ['深刻', 'しんこく', '严重', '深刻'], ['看病', 'かんびょう', '护理病人', '看病（就医）'], ['合同', 'ごうどう', '联合、合并', '合同（契约）'], ['約束', 'やくそく', '约定', '约束'],
    ['質問', 'しつもん', '提问', '质问'], ['経理', 'けいり', '会计事务', '经理'], ['文句', 'もんく', '牢骚、意见', '文句（句子）'], ['湯', 'ゆ', '热水', '汤'],
    ['猪', 'いのしし', '野猪', '猪'], ['暗算', 'あんざん', '心算', '暗算（暗中算计）'], ['得意', 'とくい', '擅长；拿手', '得意（自满）'], ['先生', 'せんせい', '老师；医生', '先生（对男子的称呼）'],
  ];
  // 码位相同、日本字形不一样的字（必须用日本字体才看得出）
  const SAMECODE = '直骨角写片包次戸半化今令免歯周差象海器'.split('');
  const need = () => J.loadKanji().then(() => J.opt('data/audio-words.js'));
  const kvg = c => J.need(`data/kvg/k${String(c.codePointAt(0) % 32).padStart(2, '0')}.js`).then(() => (J.KVG || {})[c]);
  J.route('/kanji', async () => {
    await need();
    const n = Object.keys(J.KANJI).length, nf = Object.keys(J.KFORMS).length;
    return `<div class="ph"><div><div class="eyebrow">汉字神社 · かんじ</div><h1>你认识的汉字，是学日语的超能力</h1>
      <p class="lead">本站课本里一共出现 ${n} 个汉字。中国学生几乎不用重新学「意思」，要专门练的是三件事：<b>读音</b>（音读和训读）、<b>字形</b>（${nf} 个字和简体写法不同）、<b>同形异义</b>（手紙 是「信」）。</p></div></div>
      <div class="grid g2">
        <a class="card hover mod c-yamabuki" href="#/kanji/rules"><div class="art">🔮</div><div><h3>从普通话推音读</h3><p>-ng 结尾 → 长音（東 dōng → とう）；-n 结尾 → ん（山 shān → さん）……用本站全部汉字验证过的规律</p></div></a>
        <a class="card hover mod c-shu" href="#/kanji/forms"><div class="art">✍️</div><div><h3>中日字形对照</h3><p>図≠图、歩≠步、駅≠驿；还有码位一样、写法不同的「直」「骨」「角」</p></div></a>
        <a class="card hover mod c-fuji" href="#/kanji/ff"><div class="art">🎭</div><div><h3>同形异义词</h3><p>${FF.length} 个最容易望文生义的词：大家、丈夫、汽車、勉強……</p></div></a>
        <a class="card hover mod c-matcha" href="#/kanji/list"><div class="art">⛩️</div><div><h3>汉字字典</h3><p>每个字的音读、训读、日本笔顺动画，以及课本里的例词</p></div></a>
      </div>
      <div class="sec-title"><h2>码位相同、字形不同</h2><span class="ja" lang="ja">同じ字、違う形</span></div>
      <div class="card"><p class="small muted" style="margin-top:0">左边用日本字体，右边用中文字体——同一个字，笔画不一样。本站所有日文都用日本字体显示，照着写就不会错。</p>
        <div class="grid g6">${SAMECODE.map(c => `<a class="card flat hover" href="#/kanji/c/${c}" style="text-align:center;padding:10px"><span lang="ja" style="font:600 40px var(--font-ja)">${c}</span><span lang="zh-CN" style="font:400 40px var(--font-ui);color:var(--ink-3);margin-left:8px">${c}</span></a>`).join('')}</div></div>`;
  }, { crumb: [['汉字神社']], tab: 'learn' });

  J.route('/kanji/rules', async () => {
    await need();
    return `<div class="ph"><div><div class="eyebrow">普通话 → 音读</div><h1>汉字的音读，有一半能从普通话「猜」出来</h1>
      <p class="lead">日语音读是古代汉语传过去的读音，和今天的普通话同源。下面每条规律都用本站课本里的全部汉字（KANJIDIC2 的拼音和音读）逐字核对过，百分比是「至少有一个音读符合」的字所占的比例。有例外，所以叫规律不叫规则。</p></div><a class="btn shu" href="#/kanji/q/rules">🔮 猜音读 10 题</a></div>
      <div class="stack">${J.KRULES.map(r => `<div class="card"><div class="row between"><h3 style="margin:0">${esc(r.d)}</h3><span class="chip ${r.ok / r.n > .9 ? 'matcha' : r.ok / r.n > .7 ? 'yamabuki' : 'shu'}">${r.ok}/${r.n} 字 · ${Math.round(r.ok / r.n * 100)}%</span></div>
        <div class="row" style="margin-top:10px;gap:8px">${r.hit.slice(0, 14).map(c => { const k = J.KANJI[c]; return `<a class="chip" href="#/kanji/c/${c}" title="${esc(k.py.join(' '))}"><b lang="ja" style="font-size:16px">${c}</b>${esc((k.py[0] || '').replace(/\d/, ''))} → <span lang="ja">${esc(k.on.slice(0, 2).join('・'))}</span></a>`; }).join('')}</div>
        ${r.miss.length ? `<p class="small muted" style="margin:8px 0 0">例外：${r.miss.slice(0, 10).map(c => `<a href="#/kanji/c/${c}" lang="ja">${c}</a>（<span lang="ja">${esc(J.KANJI[c].on.join('・'))}</span>）`).join('　')}</p>` : ''}</div>`).join('')}</div>`;
  }, { crumb: [['汉字神社', '#/kanji'], ['普通话 → 音读']], tab: 'learn' });

  J.route('/kanji/forms', async () => {
    await need();
    const tb = Object.entries(J.KANJI).filter(([, k]) => k.tb), all = Object.entries(J.KFORMS);
    return `<div class="ph"><div><div class="eyebrow">字形对照</div><h1>日本字形 ≠ 简体字</h1><p class="lead">课本里有 ${all.length} 个汉字和简体写法不同。写日语时要写左边的日本字形；考试里写成简体字算错。</p></div><a class="btn shu" href="#/kanji/q/forms">✍️ 字形辨析 10 题</a></div>
      ${tb.length ? `<div class="sec-title"><h2>高中必修课本里的「日中汉字对照表」</h2></div><div class="grid g6">${tb.map(([c, k]) => cell(c, k.tb)).join('')}</div>` : ''}
      <div class="sec-title"><h2>全部（按课本里出现的次数排）</h2></div>
      <div class="grid g6">${all.sort((a, b) => J.KANJI[b[0]].ex.length - J.KANJI[a[0]].ex.length).map(([c, z]) => cell(c, z)).join('')}</div>`;
    function cell(c, z) { return `<a class="card flat hover" href="#/kanji/c/${c}" style="text-align:center;padding:10px 6px"><span lang="ja" style="font:600 34px/1.2 var(--font-ja)">${c}</span><span style="color:var(--ink-3);margin:0 4px">≠</span><span lang="zh-CN" style="font:400 30px/1.2 var(--font-ui);color:var(--ink-3)">${z}</span></a>`; }
  }, { crumb: [['汉字神社', '#/kanji'], ['字形对照']], tab: 'learn' });

  J.route('/kanji/ff', () => `<div class="ph"><div><div class="eyebrow">同形异义词</div><h1>长得一样，意思不一样</h1><p class="lead">这些词用中文的意思去猜，一定会错。先遮住右边想一想，再看答案。</p></div><a class="btn shu" href="#/kanji/q/ff">🎭 测一测</a></div>
    <div class="grid g2">${FF.map(([w, k, ja, zh]) => `<div class="card row nowrap" style="gap:16px">${J.playBtn(w)}<div style="flex:1">${J.wordHTML({ ja: w, kana: k })}</div><div style="text-align:right"><div><b>日语：</b>${esc(ja)}</div><div class="small muted">中文「${esc(zh)}」</div></div></div>`).join('')}</div>`,
  { crumb: [['汉字神社', '#/kanji'], ['同形异义词']], tab: 'learn' });

  J.route('/kanji/list', async (p) => {
    await need();
    const q = p.q.q || '';
    const list = Object.entries(J.KANJI).filter(([c, k]) => !q || c === q || k.on.some(o => o.includes(JA.toHira(q))) || k.kun.some(o => o.includes(q)) || (k.py || []).some(y => y.replace(/\d/, '') === q)).sort((a, b) => b[1].ex.length - a[1].ex.length);
    return `<div class="ph"><div><div class="eyebrow">汉字字典</div><h1>${list.length} 个汉字</h1><p class="lead">按在课本词汇里出现的多少排序。可以搜汉字、音读（假名）或拼音（不带声调，如 xue）。</p></div>
      <form class="row" onsubmit="location.hash='#/kanji/list?q='+encodeURIComponent(this.q.value);return false"><input class="input" name="q" value="${esc(q)}" placeholder="学 / がく / xue" style="width:220px"><button class="btn">搜</button></form></div>
      <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:8px">${list.slice(0, 600).map(([c, k]) => `<a class="card flat hover" href="#/kanji/c/${c}" style="text-align:center;padding:8px 4px" title="${esc(k.on.join('・'))}"><div lang="ja" style="font:600 30px/1.2 var(--font-ja)">${c}</div><div class="tiny muted" lang="ja" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(k.on[0] || (k.kun[0] || '').split('.')[0])}</div></a>`).join('')}</div>`;
  }, { crumb: [['汉字神社', '#/kanji'], ['字典']], tab: 'learn' });

  J.route('/kanji/c/:c', async (p) => {
    await need();
    const c = p.c, k = J.KANJI[c] || { on: [], kun: [], py: [], ex: [] };
    J.crumb([['汉字神社', '#/kanji'], [c]]);
    setTimeout(async () => { const st = await kvg(c).catch(() => null); const box = J.$('#kst'); if (box && st) { J.animateStrokes(box, st); J.$('#kst-go').onclick = () => J.animateStrokes(box, st); J.tracer(J.$('#ktr'), st, () => J.toast('写对了！')); } else if (box) box.innerHTML = '<p class="muted small" style="padding:20px">暂无笔顺数据</p>'; }, 0);
    const kun = k.kun.map(x => { const [a, b] = x.replace(/-/g, '').split('.'); return b ? `${a}<span class="muted">（${b}）</span>` : a; });
    return `<div class="grid g2">
      <div class="card" style="text-align:center"><div class="row" style="justify-content:center;gap:24px"><span lang="ja" style="font:600 120px/1 var(--font-ja)">${c}</span>${k.zh || k.tb ? `<div><div class="small muted">简体</div><span lang="zh-CN" style="font:400 64px/1 var(--font-ui);color:var(--ink-3)">${k.zh || k.tb}</span></div>` : ''}</div>
        <div class="row" style="justify-content:center;margin-top:12px;gap:8px"><span class="chip">${k.sc || '?'} 画</span>${k.j ? `<span class="chip ai">旧 JLPT ${k.j} 级</span>` : ''}${k.g ? `<span class="chip">日本小学 ${k.g <= 6 ? k.g + ' 年级' : '常用'}</span>` : ''}${k.py.length ? `<span class="chip yamabuki">拼音 ${esc(k.py.join(' '))}</span>` : ''}</div>
        <div class="row" style="justify-content:center;gap:20px;margin-top:16px;align-items:flex-start"><div><div class="small muted">笔顺</div><div class="stroke-box" id="kst"></div><button class="btn ghost sm" id="kst-go" style="margin-top:8px">▶ 再看一次</button></div><div><div class="small muted">描一描</div><div class="stroke-box" id="ktr"></div></div></div></div>
      <div class="card stack"><div><h3>音读（音読み）</h3><div lang="ja" style="font-size:22px">${k.on.length ? k.on.map(esc).join('・') : '<span class="muted small">无</span>'}</div><p class="small muted" style="margin:4px 0 0">从古汉语借来的读音，多用在两个字以上的词里。</p></div>
        <div><h3>训读（訓読み）</h3><div lang="ja" style="font-size:20px">${kun.length ? kun.join('・') : '<span class="muted small">无</span>'}</div><p class="small muted" style="margin:4px 0 0">日语固有词借这个汉字来写；括号里是送假名。</p></div>
        <div><h3>课本里的词</h3><div class="wlist">${k.ex.map(e => `<div class="wrow" style="grid-template-columns:auto 1fr auto">${J.playBtn(e[0])}<div>${J.wordHTML({ ja: e[0], kana: e[1] })}</div><span class="small muted">${esc(e[2])}</span></div>`).join('') || '<span class="muted small">无</span>'}</div></div></div></div>`;
  }, { crumb: [['汉字神社', '#/kanji']], tab: 'learn' });

  /* ---------- 练习 ---------- */
  J.route('/kanji/q/:t', async (p, main) => {
    await need();
    const items = [];
    if (p.t === 'ff') {
      for (const [w, k, ja, zh] of J.sample(FF, 10)) items.push({ id: 'ff:' + w, dim: 'r', kind: 'choice', ask: '这个日语词是什么意思？（别按中文猜！）', prompt: `<div class="q-mid">${J.wordHTML({ ja: w, kana: k })}</div>`,
        options: J.shuffle([ja, zh.replace(/（.*）/, '').replace(/^（字面）/, '') || zh, ...J.sample(FF.filter(x => x[0] !== w), 2).map(x => x[2])]).map(x => ({ html: esc(x), val: x })), answer: ja, cat: 'false_friend', why: `「<span lang="ja">${w}</span>」在日语里是「${esc(ja)}」；中文里的「${esc(zh)}」是另一回事。`, after: () => J.say(w) });
    } else if (p.t === 'forms') {
      const all = Object.entries(J.KFORMS).filter(([c, z]) => z && z !== c && [...z].length === 1);
      for (const [c, z] of J.sample(all, 10)) {
        const ex = (J.KANJI[c].ex[0] || [c, ''])[0];
        items.push({ id: 'kf:' + c, dim: 'w', kind: 'choice', ask: `写日语「${esc(J.KANJI[c].ex[0] ? J.KANJI[c].ex[0][2] : '')}」时，用哪个字？`, prompt: `<div class="q-mid" lang="ja">${esc(ex.replace(c, '□'))}</div>`,
          options: J.shuffle([{ html: `<span lang="ja">${c}</span>`, val: c }, { html: `<span lang="zh-CN" style="font-family:var(--font-ui)">${z}</span>`, val: z }]), answer: c, cat: 'kanji_form', why: `日本字形「<span lang="ja">${c}</span>」，简体是「${z}」。` });
      }
    } else {
      // 猜音读：给汉字和拼音，选音读
      const pool = [];
      for (const r of J.KRULES.filter(r => r.ok / r.n > .85)) for (const c of r.hit.slice(0, 40)) pool.push([c, r]);
      for (const [c, r] of J.sample(pool, 10)) {
        const k = J.KANJI[c], ans = k.on[0];
        const foils = J.sample(Object.values(J.KANJI).map(x => x.on[0]).filter(o => o && o !== ans && !k.on.includes(o)), 12);
        // 干扰项：一半挑「不符合这条规律」的读音
        const bad = foils.filter(o => r.id === 'ng' ? !/[うい]$/.test(o) : r.id === 'n' ? !/ん$/.test(o) : true).slice(0, 2), rest = foils.filter(o => !bad.includes(o)).slice(0, 3 - bad.length);
        items.push({ id: 'kr:' + c, dim: 'on', kind: 'choice', ask: `「${c}」普通话读 <b>${esc((k.py[0] || '').replace(/\d/, ''))}</b>，猜猜它的音读？`, prompt: `<div class="q-big" lang="ja">${c}</div>`,
          options: J.shuffle([ans, ...bad, ...rest]).map(o => ({ html: esc(o), val: o, ja: true })), check: v => k.on.includes(v), answer: ans, cat: 'kanji_read', why: `${esc(r.d)}。「${c}」的音读：<span lang="ja">${esc(k.on.join('・'))}</span>；例词：${k.ex.slice(0, 2).map(e => `<span lang="ja">${esc(e[0])}（${esc(e[1])}）</span>`).join('、')}` });
      }
    }
    J.runQuiz(main, { items, back: p.t === 'ff' ? '#/kanji/ff' : p.t === 'forms' ? '#/kanji/forms' : '#/kanji/rules', mod: 'kanji', again: () => J.render() });
  }, { crumb: [['汉字神社', '#/kanji'], ['练习']], tab: 'learn' });
})();
