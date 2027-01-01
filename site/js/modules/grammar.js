/* 语法工坊：课本「讲解」里的全部语法点（例句→找规律→看讲解→练习），书末语法项目总表，
   以及中国学生的五个难点专题：は/が、助词、授受动词（2D 动画）、自他动词、敬语 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, ruby = s => JA.ruby(s || '', esc);
  const need = () => J.need('data/grammar.js').then(() => J.opt('data/audio-grammar.js'));
  const BN = { c8n: '八年级', c9: '九年级', g1: '必修一', g2: '必修二', bj1: '标日初上', bj2: '标日初下' };
  const TOPICS = [['wa', '🅰️', 'は 和 が', '话题和主语、新信息和旧信息'], ['jr', '🎁', '授受动词', 'あげる・くれる・もらう：东西往哪边走'], ['jita', '🚪', '自动词和他动词', 'ドアが開く ↔ ドアを開ける'], ['keigo', '🙇', '敬语', '尊他语、自谦语：对老师怎么说'], ['kosoado', '📍', 'こそあど（3D）', 'これ・それ・あれ：按距离选'], ['notes', '📒', '基础知识总结', '《日语基础知识总结》1、2 全文']];
  J.route('/grammar', async (p) => {
    await need();
    const G = J.GRAMMAR, b = p.q.b || '', list = G.points.filter(x => !b || x.b === b);
    const byL = []; for (const x of list) { const k = x.b + ':' + x.l; let g = byL.find(y => y.k === k); if (!g) byL.push(g = { k, b: x.b, l: x.l, lt: x.lt, ps: [] }); g.ps.push(x); }
    return `<div class="ph"><div><div class="eyebrow">语法工坊 · ぶんぽう</div><h1>语法：先看例句，自己找规律</h1>
      <p class="lead">共 ${G.points.length} 个课本语法点，例句和中文都出自课本。每个语法点按「例句 → 找规律 → 看讲解 → 练习」走：自己先发现的规律，比直接背记得牢。</p></div></div>
      <div class="sec-title"><h2>难点专题</h2><span class="ja" lang="ja">中国人がつまずくところ</span></div>
      <div class="grid g3">${TOPICS.map(([id, ic, n, d]) => `<a class="card hover mod c-fuji" href="${id === 'kosoado' ? '#/3d/kosoado' : '#/grammar/t/' + id}"><div class="art">${ic}</div><div><h3>${n}</h3><p>${d}</p></div></a>`).join('')}</div>
      ${J.has('data/gkgrammar.js') ? `<div class="sec-title"><h2>高考语法</h2><span class="ja" lang="ja">こうこうぶんぽう</span></div><div class="grid g2">
        <a class="card hover mod c-shu" href="#/gk"><div class="art">📅</div><div><h3>30 天搞定高考日语语法</h3><p>30 天 303 个语法点：接续、说明、书上的例句；每天学完做句型辨认和当天真题</p></div></a>
        <a class="card hover mod c-ai" href="#/gk"><div class="art">🧠</div><div><h3>高考日语语法思维导图全解</h3><p>45 张思维导图、112 个常考句型详解、190 条句型汇总表</p></div></a></div>` : ''}
      <div class="sec-title"><h2>课本语法点</h2><span class="sp"></span><div class="seg">${[['', '全部'], ...Object.entries(BN).filter(([k]) => G.points.some(x => x.b === k))].map(([k, n]) => `<button class="${k === b ? 'on' : ''}" onclick="location.hash='#/grammar${k ? '?b=' + k : ''}'">${n}</button>`).join('')}</div></div>
      ${byL.map(g => `<div class="card" style="margin-bottom:12px"><div class="row between"><b>${BN[g.b]} · 第 ${g.l} 课 <span lang="ja" class="muted">${esc(g.lt)}</span></b><a class="small" href="#/lesson/${g.b}/${g.l}?t=gram">在课文里看 →</a></div>
        <div class="row" style="margin-top:8px">${g.ps.map(x => `<a class="chip ${J.level(x.id, ['r']) >= 2 ? 'matcha' : ''}" href="#/grammar/p/${encodeURIComponent(x.id)}" lang="ja" style="font-size:15px">${esc(x.form)}</a>`).join('')}</div></div>`).join('')}
      <div class="sec-title"><h2>书末语法项目总表</h2></div><div class="grid g2">${Object.entries(G.tables).map(([k, rows]) => `<a class="card hover" href="#/grammar/table/${k}"><h3>${BN[k]} · 语法项目</h3><p class="small muted">${rows.length} 条：形式、意义、例句、课次</p></a>`).join('')}</div>`;
  }, { crumb: [['语法工坊']], tab: 'learn' });

  J.route('/grammar/p/:id', async (p) => {
    await need();
    const g = J.GRAMMAR.points.find(x => x.id === p.id); if (!g) return '<div class="empty">没有这个语法点</div>';
    J.crumb([['语法工坊', '#/grammar'], [g.form]]);
    const same = J.GRAMMAR.points.filter(x => x.b === g.b && x.l === g.l), i = same.indexOf(g);
    setTimeout(() => {
      J.$('#g-reveal').onclick = () => { J.$('#g-note').classList.remove('hide'); J.$('#g-reveal').remove(); J.$$('.g-zh').forEach(x => x.classList.remove('hide')); };
      J.$('#g-zh').onclick = () => J.$$('.g-zh').forEach(x => x.classList.remove('hide'));
      const q = J.$('#g-q'); if (q) q.onclick = () => { const sents = []; for (const e of g.ex) e.s.forEach((s, k) => sents.push({ s, pt: (e.pt || [])[k] || [] })); J.runQuiz(J.$('main'), { items: J.particleItems(sents, Math.min(8, sents.length * 2)), back: location.hash, mod: 'grammar', onDone: r => { if (r.ok >= r.no) J.fsrs.grade(g.id, 'r', 3); } }); };
      J.$('#g-got').onclick = () => { J.fsrs.grade(g.id, 'r', 3); J.log({ m: 'grammar', id: g.id, ok: true, self: 1 }); J.toast('记下了，过几天再来考你'); };
    }, 0);
    return `<div class="ph"><div><div class="eyebrow">${BN[g.b]} · 第 ${g.l} 课 · 语法 ${esc(g.n)}</div><h1 lang="ja">${esc(g.form)}</h1></div><a class="btn ghost" href="books/${g.b === 'c9' ? 'c9' : g.b}/index.html#p${g.p || ''}">📖 原书</a></div>
      <div class="card block"><h3><span class="tag">1</span>课文里的原句</h3>${g.key.map(k => `<div class="qline" lang="ja" style="font-size:20px;border-color:var(--shu)" data-say="${esc(k.s.join(''))}">◆ ${ruby(k.x)}</div>`).join('') || '<p class="muted small">（无）</p>'}</div>
      <div class="card block"><h3><span class="tag">2</span>更多例句：先猜意思，再看中文</h3>${g.ex.map((e, k) => `<div class="row nowrap" style="padding:8px 0;border-bottom:1px dashed var(--line);align-items:flex-start">${J.playBtn(e.s.join(''))}<div><div lang="ja" style="font-size:19px">(${k + 1}) ${ruby(e.x)}</div><div class="small muted g-zh hide">${esc(e.zh)}${e.ai ? ' <span class="tiny">（AI 参考译文）</span>' : ''}</div></div></div>`).join('')}<button class="btn ghost sm" id="g-zh" style="margin-top:10px">显示中文</button></div>
      <div class="card block"><h3><span class="tag">3</span>找规律</h3><p>${esc(g.form)} 在这些句子里起什么作用？前面接的是什么形式？想好了再点开讲解。</p><button class="btn shu" id="g-reveal">我想好了，看讲解</button>
        <div id="g-note" class="hide"><div class="tip ai" style="margin-top:10px">${g.note.map(esc).join('<br>') || '（课本这一条没有文字讲解，请看例句和原书）'}</div>${g.table.length ? `<pre lang="ja" style="white-space:pre-wrap;background:var(--paper-2);padding:12px;border-radius:12px;font-family:var(--font-jas)">${esc(g.table.join('\n'))}</pre>` : ''}</div></div>
      <div class="card block"><h3><span class="tag">4</span>练习</h3><div class="row">${g.ex.some(e => (e.pt || []).some(x => x.length)) ? '<button class="btn" id="g-q">助词填空</button>' : ''}${/V|动词|て|た|ない|ば|よう/.test(g.form) ? '<a class="btn ghost" href="#/conj">去变形机</a>' : ''}<button class="btn matcha" id="g-got">✓ 我掌握了</button><button class="btn ghost" data-ai-ask="请用中文给初中生讲讲日语语法「${esc(g.form)}」，再出两道小题考我，先别给答案。">🤖 让 AI 老师讲讲</button></div></div>
      <div class="row between" style="margin-top:20px">${same[i - 1] ? `<a class="btn ghost" href="#/grammar/p/${encodeURIComponent(same[i - 1].id)}">← ${esc(same[i - 1].form)}</a>` : '<span></span>'}${same[i + 1] ? `<a class="btn ghost" href="#/grammar/p/${encodeURIComponent(same[i + 1].id)}">${esc(same[i + 1].form)} →</a>` : '<span></span>'}</div>`;
  }, { crumb: [['语法工坊', '#/grammar']], tab: 'learn' });

  J.route('/grammar/table/:b', async (p) => {
    await need();
    const rows = J.GRAMMAR.tables[p.b] || [];
    J.crumb([['语法工坊', '#/grammar'], [BN[p.b] + ' 语法项目']]);
    return `<div class="ph"><div><div class="eyebrow">书末附录</div><h1>${BN[p.b]} · 语法项目</h1><p class="lead">课本书末的语法总表（扫描页逐字转写）。点例句可以听。</p></div></div>
      <div class="tablewrap"><table class="ctable"><tr><th>形式</th><th>意义</th><th>例句</th><th>课次</th></tr>${rows.map(r => `<tr><td lang="ja" class="ja" style="white-space:nowrap">${esc(r.form)}</td><td class="small">${esc(r.m)}</td><td lang="ja">${r.ex.map(e => `<div data-say="${esc(e.s.join(''))}" style="cursor:pointer">${ruby(e.x)}</div>`).join('')}</td><td class="small muted" style="white-space:nowrap">${esc(r.ref)}</td></tr>`).join('')}</table></div>`;
  }, { crumb: [['语法工坊', '#/grammar']], tab: 'learn' });

  /* ---------- 专题 ---------- */
  const WA = [['誰（　）この絵を描きましたか。', 'が', '疑问词做主语用「が」'], ['私（　）中学生です。', 'は', '提出话题「我」，后面说明'], ['私は猫（　）好きです。', 'が', '「好き・嫌い・上手・欲しい」的对象用「が」'],
    ['あそこに犬（　）います。', 'が', '「～に～がいる/ある」：存在的东西是新信息'], ['これは母（　）作ったケーキです。', 'が', '修饰名词的小句里，主语用「が」'], ['日本語（　）少し分かります。', 'が', '「分かる・できる」的对象用「が」'],
    ['今日（　）いい天気ですね。', 'は', '「今日」是话题'], ['あ、雨（　）降ってきました。', 'が', '眼前看到的新情况用「が」'], ['肉は好きですが、魚（　）嫌いです。', 'は', '对比两样东西用「は」'],
    ['どれ（　）あなたの傘ですか。', 'が', '疑问词做主语用「が」'], ['象は鼻（　）長いです。', 'が', '「AはBがC」：大话题用は，小主语用が'], ['この本（　）もう読みました。', 'は', '把宾语提到前面当话题，用「は」']];
  const JITA = [['開く', 'あく', '開ける', 'あける', 'ドア', '门', '🚪'], ['閉まる', 'しまる', '閉める', 'しめる', '窓', '窗户', '🪟'], ['始まる', 'はじまる', '始める', 'はじめる', '授業', '课', '🔔'],
    ['つく', 'つく', 'つける', 'つける', '電気', '灯', '💡'], ['消える', 'きえる', '消す', 'けす', '電気', '灯', '🌑'], ['落ちる', 'おちる', '落とす', 'おとす', '財布', '钱包', '👛'],
    ['入る', 'はいる', '入れる', 'いれる', 'お茶', '茶', '🍵'], ['止まる', 'とまる', '止める', 'とめる', '車', '车', '🚗'], ['壊れる', 'こわれる', '壊す', 'こわす', 'パソコン', '电脑', '💻'],
    ['集まる', 'あつまる', '集める', 'あつめる', '学生', '学生', '🧑‍🤝‍🧑'], ['決まる', 'きまる', '決める', 'きめる', '日にち', '日期', '📅'], ['起きる', 'おきる', '起こす', 'おこす', '弟', '弟弟', '⏰'],
    ['出る', 'でる', '出す', 'だす', 'ごみ', '垃圾', '🗑️'], ['並ぶ', 'ならぶ', '並べる', 'ならべる', '本', '书', '📚'], ['変わる', 'かわる', '変える', 'かえる', '予定', '计划', '🔄'], ['直る', 'なおる', '直す', 'なおす', '時計', '钟表', '🛠️']];
  const KEIGO = [['行く／来る', 'いらっしゃる', '参る（まいる）'], ['いる', 'いらっしゃる', 'おる'], ['言う', 'おっしゃる', '申す（もうす）'], ['食べる／飲む', '召し上がる（めしあがる）', 'いただく'], ['見る', 'ご覧になる（ごらんになる）', '拝見する（はいけんする）'],
    ['する', 'なさる', 'いたす'], ['知っている', 'ご存じだ（ごぞんじだ）', '存じている（ぞんじている）'], ['会う', 'お会いになる', 'お目にかかる'], ['あげる', '—', 'さしあげる'], ['もらう', '—', 'いただく'], ['くれる', 'くださる', '—'], ['聞く／訪ねる', 'お聞きになる', '伺う（うかがう）']];
  J.route('/grammar/t/:t', async (p, main) => {
    await need();
    const t = p.t;
    if (t === 'wa') return `<div class="ph"><div><div class="eyebrow">专题</div><h1>は 和 が</h1><p class="lead">一句话版本：<b>は</b> 说「关于……（话题）」，后面是重点；<b>が</b> 把重点放在前面的名词上（谁？哪个？）。</p></div><a class="btn shu" href="#/grammar/q/wa">测一测 12 题</a></div>
      <div class="grid g2">${[['は', '话题、已知信息、对比', ['私は学生です。（关于我：是学生）', '肉は食べますが、魚は食べません。（对比）', 'この本はもう読みました。（宾语提前当话题）']], ['が', '新信息、疑问词主语、小句主语、能力好恶的对象', ['誰が来ましたか。—田中さんが来ました。', '私は音楽が好きです。', '母が作った料理はおいしいです。', 'あ、雨が降ってきた。']]].map(([k, d, ex]) => `<div class="card"><h2 lang="ja" style="margin:0">${k}</h2><p class="muted">${d}</p>${ex.map(e => { const [ja, zh] = e.split('（'); return `<div class="qline" lang="ja" data-say="${esc(ja.split('—').join(''))}">${esc(ja)}${zh ? `<span class="small muted">（${esc(zh)}</span>` : ''}</div>`; }).join('')}</div>`).join('')}</div>`;
    if (t === 'jr') return jr();
    if (t === 'jita') return `<div class="ph"><div><div class="eyebrow">专题</div><h1>自动词和他动词</h1><p class="lead">自动词：东西自己变了（<b>Nが</b> + 自动词）；他动词：有人去动它（<b>Nを</b> + 他动词）。成对记，一次记两个。</p></div><a class="btn shu" href="#/grammar/q/jita">测一测</a></div>
      <div class="grid g2">${JITA.map(([a, ak, b, bk, n, nz, e]) => `<div class="card row nowrap" style="gap:14px"><span style="font-size:40px">${e}</span><div style="flex:1"><div lang="ja" data-say="${n}が${a}" style="cursor:pointer"><b>${n}が${a}</b><span class="small muted">（${ak}）</span></div><div class="small muted">${nz}自己${'变化'}——自动词</div>
        <div lang="ja" data-say="${n}を${b}" style="cursor:pointer;margin-top:6px"><b>${n}を${b}</b><span class="small muted">（${bk}）</span></div><div class="small muted">有人让${nz}变化——他动词</div></div></div>`).join('')}</div>`;
    if (t === 'keigo') return `<div class="ph"><div><div class="eyebrow">专题</div><h1>敬语：尊他语和自谦语</h1><p class="lead"><b>尊他语</b>抬高对方的动作（老师<b>いらっしゃいます</b>）；<b>自谦语</b>压低自己的动作（我<b>参ります</b>）。方向弄反是最常见的错误。</p></div><a class="btn shu" href="#/grammar/q/keigo">测一测</a></div>
      <div class="tablewrap"><table class="ctable"><tr><th>普通说法</th><th>尊他语（对方做）</th><th>自谦语（我做）</th></tr>${KEIGO.map(r => `<tr>${r.map((c, i) => `<td lang="ja" class="${i ? 'ja' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>
      <div class="tip" style="margin-top:14px">万能公式：尊他语「<b>お＋ます形去ます＋になる</b>」（お読みになる），自谦语「<b>お＋ます形去ます＋する</b>」（お持ちする）。上表是不按公式变的特殊敬语，要专门记。</div>`;
    if (t === 'notes') { const N = J.GRAMMAR.notes; return `<div class="ph"><div><div class="eyebrow">《日语基础知识总结》</div><h1>基础知识总结 1 · 2</h1><p class="lead">原资料全文（PDF 文字层），按页排列。要看原版式请点「原书」。</p></div><div class="row"><a class="btn ghost" href="books/jc1/index.html">原书 1</a><a class="btn ghost" href="books/jc2/index.html">原书 2</a></div></div>
      ${['jc1', 'jc2'].map(k => `<div class="sec-title"><h2>总结 ${k.slice(-1)}</h2></div>${N[k].map(pg => `<div class="card" style="margin-bottom:10px"><div class="small muted">第 ${pg.p} 页</div>${pg.b ? pg.b.map(b => b.t === 'h' ? `<h3>${esc(b.x)}</h3>` : `<div class="${/[\u3040-\u30ff]/.test(b.x) ? 'qline' : 'zhline'}" ${/[\u3040-\u30ff]/.test(b.x) ? 'lang="ja"' : ''}>${ruby(b.x).replace(/\n/g, '<br>').replace(/｜/g, '<span class="muted"> ｜ </span>')}</div>`).join('') : `<div lang="ja" style="columns:2 220px;font-size:15px">${pg.lines.map(l => `<div>${esc(l)}</div>`).join('')}</div>`}</div>`).join('')}`).join('')}`; }
    return '<div class="empty">没有这个专题</div>';
  }, { crumb: [['语法工坊', '#/grammar'], ['专题']], tab: 'learn' });

  /* 授受动词：点选「谁给谁」，箭头动画演示东西往哪边走 */
  const PEOPLE = [['私', '我', 'in'], ['母', '妈妈', 'in'], ['弟', '弟弟', 'in'], ['友達', '朋友', 'out'], ['先生', '老师', 'out'], ['田中さん', '田中', 'out']];
  /** 视点远近：我 0 < 自己人 1 < 外人 2。
      あげる：收的人不是「我」，且给的人不比收的人离我远；くれる：给的人不是「我」，收的人是「我/自己人」且比给的人离我近；
      もらう：给的人不是「我」，收的人不比给的人离我远（站在收的人一边说） */
  const near = i => i === 0 ? 0 : PEOPLE[i][2] === 'in' ? 1 : 2;
  function jrSentence(g, r) {
    if (g === r) return null;
    const G = PEOPLE[g], R = PEOPLE[r], out = [];
    if (r !== 0 && near(g) <= near(r)) out.push(['あげる', `${G[0]}は${R[0]}に本をあげました。`, `${G[1]}给${R[1]}：东西从${near(g) < 2 ? '我这边' : '一个人'}给出去，用「あげる」。`, 'g']);
    if (g !== 0 && near(r) < near(g) && near(r) <= 1) out.push(['くれる', `${G[0]}は${r === 0 ? '（私に）' : R[0] + 'に'}本をくれました。`, `${G[1]}给${R[1]}：东西给到「我这边」，用「くれる」。`, 'g']);
    if (g !== 0 && near(r) <= near(g)) out.push(['もらう', `${R[0]}は${G[0]}に（から）本をもらいました。`, `站在${R[1]}这边说「得到」，用「もらう」，给的人后面用「に」或「から」。`, 'r']);
    return out;
  }
  function jr() {
    setTimeout(() => {
      let g = 3, r = 0;
      const draw = () => {
        J.$$('.jr-p').forEach(b => { const i = +b.dataset.i; b.classList.toggle('on', i === g); b.style.outline = i === r ? '3px solid var(--shu)' : ''; });
        const opts = jrSentence(g, r), box = J.$('#jr-out');
        box.innerHTML = !opts ? '<p class="muted">给的人和收的人不能是同一个</p>' : opts.map(([v, s, z]) => `<div class="qline" style="border-color:var(--matcha)"><b lang="ja" style="font-size:20px">${v}</b>　<span lang="ja" data-say="${esc(s)}" style="cursor:pointer;font-size:18px">${esc(s)}</span><div class="small muted">${esc(z)}</div></div>`).join('');
        const a = J.$('#jr-arrow'), pg = J.$(`.jr-p[data-i="${g}"]`), pr = J.$(`.jr-p[data-i="${r}"]`), wrap = J.$('#jr-stage').getBoundingClientRect();
        if (pg && pr && g !== r) { const A = pg.getBoundingClientRect(), B = pr.getBoundingClientRect(); a.setAttribute('x1', A.left + A.width / 2 - wrap.left); a.setAttribute('y1', A.top + A.height / 2 - wrap.top); a.setAttribute('x2', B.left + B.width / 2 - wrap.left); a.setAttribute('y2', B.top + B.height / 2 - wrap.top); a.style.opacity = 1; a.classList.remove('fly'); void a.getBoundingClientRect(); a.classList.add('fly'); } else a.style.opacity = 0;
      };
      J.$$('.jr-p').forEach(b => b.onclick = e => { const i = +b.dataset.i; if (e.shiftKey || J.$('#jr-mode').dataset.m === 'r') r = i; else g = i; draw(); });
      J.$('#jr-mode').onclick = e => { const m = e.target.closest('button'); if (!m) return; J.$('#jr-mode').dataset.m = m.dataset.m; J.$$('#jr-mode button').forEach(x => x.classList.toggle('on', x === m)); };
      draw(); addEventListener('resize', draw); J.onLeave(() => removeEventListener('resize', draw));
    }, 0);
    return `<div class="ph"><div><div class="eyebrow">专题</div><h1>授受动词：东西往哪边走？</h1><p class="lead">日语按「我这边（自己人）」和「外面的人」来分：<b>あげる</b> 往外给，<b>くれる</b> 给到我这边，<b>もらう</b> 站在接收方说「得到」。先选「谁给」，再选「谁收」。</p></div><a class="btn shu" href="#/grammar/q/jr">测一测</a></div>
      <div class="card"><div class="seg" id="jr-mode" data-m="g"><button class="on" data-m="g">① 选：谁给</button><button data-m="r">② 选：谁收</button></div>
        <div id="jr-stage" style="position:relative;margin-top:14px"><svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d9503b"/></marker></defs><line id="jr-arrow" stroke="#d9503b" stroke-width="4" stroke-dasharray="10 8" marker-end="url(#ah)"/></svg>
          <div class="grid g2"><div class="card flat" style="background:var(--matcha-soft)"><b>我这边（自己人）</b><div class="row" style="margin-top:10px">${PEOPLE.filter(x => x[2] === 'in').map(x => `<button class="chip jr-p" data-i="${PEOPLE.indexOf(x)}" style="height:56px;font-size:16px;padding:0 18px" lang="ja">${x[0]}<span class="small muted">（${x[1]}）</span></button>`).join('')}</div></div>
          <div class="card flat" style="background:var(--ai-soft)"><b>外面的人</b><div class="row" style="margin-top:10px">${PEOPLE.filter(x => x[2] === 'out').map(x => `<button class="chip jr-p" data-i="${PEOPLE.indexOf(x)}" style="height:56px;font-size:16px;padding:0 18px" lang="ja">${x[0]}<span class="small muted">（${x[1]}）</span></button>`).join('')}</div></div></div></div>
        <div id="jr-out" style="margin-top:14px"></div></div>
      <div class="tip" style="margin-top:14px">敬语版：给长辈用 <b lang="ja">さしあげる</b>，长辈给我用 <b lang="ja">くださる</b>，从长辈那里得到用 <b lang="ja">いただく</b>。加在て形后面表示「为别人做事」：<span lang="ja">教えてあげる・教えてくれる・教えてもらう</span>。</div>
      <style>#jr-arrow{transition:opacity .2s}#jr-arrow.fly{animation:dash 1s linear infinite}@keyframes dash{to{stroke-dashoffset:-36}}</style>`;
  }
  J.route('/grammar/q/:t', async (p, main) => {
    await need();
    let items = [];
    if (p.t === 'wa') items = J.shuffle(WA).map(([s, a, why]) => ({ id: 'wa:' + J.hash(s), dim: 'r', kind: 'choice', ask: '填「は」还是「が」？', prompt: `<div class="q-mid" lang="ja">${esc(s)}</div>`, options: [{ html: 'は', val: 'は', ja: true }, { html: 'が', val: 'が', ja: true }], answer: a, cat: 'wa_ga', why, after: () => J.say(s.replace('（　）', a)) }));
    if (p.t === 'jita') items = J.sample(JITA, 10).map(([a, ak, b, bk, n, nz]) => { const tr = Math.random() < .5; return { id: 'jt:' + a, dim: 'r', kind: 'choice', ask: tr ? `「有人把${nz}……」用哪个？` : `「${nz}自己……了」用哪个？`, prompt: `<div class="q-mid" lang="ja">${n}${tr ? 'を' : 'が'}（　）</div>`, options: J.shuffle([a, b]).map(x => ({ html: x, val: x, ja: true })), answer: tr ? b : a, cat: 'jita', why: `<span lang="ja">${n}が${a}</span>（自动词）／<span lang="ja">${n}を${b}</span>（他动词）`, after: () => J.say(n + (tr ? 'を' + b : 'が' + a)) }; });
    if (p.t === 'keigo') items = J.shuffle(KEIGO.filter(r => r[1] !== '—' && r[2] !== '—')).map(([pl, son, ken]) => { const s = Math.random() < .5; const clean = x => x.replace(/（.*）/, ''); return { id: 'kg:' + pl, dim: 'r', kind: 'choice', ask: s ? `老师「${pl}」，尊他语怎么说？` : `我「${pl}」，对老师说的自谦语是？`, prompt: '', options: J.shuffle([clean(son), clean(ken), ...J.sample(KEIGO.filter(r => r[0] !== pl).map(r => clean(r[1])).filter(x => x !== '—'), 1)]).map(x => ({ html: x, val: x, ja: true })), answer: clean(s ? son : ken), cat: 'keigo', why: `尊他语：${son}；自谦语：${ken}` }; });
    if (p.t === 'jr') {
      const pool = []; for (let g = 0; g < 6; g++) for (let r = 0; r < 6; r++) if (r !== 4) for (const o of jrSentence(g, r) || []) pool.push([g, r, o]);
      items = J.sample(pool, 10).map(([g, r, o]) => ({ id: 'jr:' + o[0], dim: 'r', kind: 'choice', ask: `${PEOPLE[g][1]} 把书给了 ${PEOPLE[r][1]}。句子主语是「${o[3] === 'g' ? PEOPLE[g][1] : PEOPLE[r][1]}」，选动词：`,
        prompt: `<div class="q-mid" lang="ja">${esc(o[1].replace(/(あげ|くれ|もらい)ました/, '（　）'))}</div>`, options: ['あげました', 'くれました', 'もらいました'].map(x => ({ html: x, val: x, ja: true })), answer: o[1].match(/(あげ|くれ|もらい)ました/)[0], cat: 'giving', why: esc(o[2]), after: () => J.say(o[1]) }));
    }
    J.runQuiz(main, { items, back: '#/grammar/t/' + p.t, mod: 'grammar', again: () => J.render() });
  }, { crumb: [['语法工坊', '#/grammar'], ['练习']], tab: 'learn' });
})();
