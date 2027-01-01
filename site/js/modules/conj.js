/* 变形机：动词三类 × 20 种形式、形容词变形。看着词尾怎么变（2D 动画），程序出题无限练，错了说清是哪条规则 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  const CLS = { v1: ['一类动词', '五段动词：词尾在 う 段（う く ぐ す つ ぬ ぶ む る），变形时在「あいうえお」五个段上变'], v2: ['二类动词', '一段动词：「い段/え段 + る」，变形时去掉る再接'], v3k: ['三类动词', '「来る」，读音会变：きます・こない・くれば'], v3s: ['三类动词', '「する」和「～する」：します・しない・すれば'] };
  const R = {
    masu: ['词尾 う段→い段 + ます（書く→書きます）', '去掉る + ます（食べる→食べます）', '来る→来ます（きます）', 'する→します'],
    masen: ['う段→い段 + ません', '去る + ません', '来ません（きません）', 'しません'],
    mashita: ['う段→い段 + ました', '去る + ました', '来ました（きました）', 'しました'],
    masendeshita: ['う段→い段 + ませんでした', '去る + ませんでした', '来ませんでした', 'しませんでした'],
    mashou: ['う段→い段 + ましょう', '去る + ましょう', '来ましょう（きましょう）', 'しましょう'],
    nai: ['う段→あ段 + ない；「う」结尾变「わ」（買う→買わない）；ある→ない', '去る + ない', '来ない（こない）', 'しない'],
    nakatta: ['あ段 + なかった', '去る + なかった', '来なかった（こなかった）', 'しなかった'],
    te: ['く→いて　ぐ→いで　う・つ・る→って　む・ぶ・ぬ→んで　す→して；例外：行く→行って', '去る + て', '来て（きて）', 'して'],
    ta: ['同て形，て→た、で→だ（書いた、読んだ、行った）', '去る + た', '来た（きた）', 'した'],
    tara: ['た形 + ら', 'た形 + ら', '来たら（きたら）', 'したら'],
    ba: ['う段→え段 + ば（書けば）', '去る + れば', '来れば（くれば）', 'すれば'],
    vol: ['う段→お段 + う（書こう）', '去る + よう', '来よう（こよう）', 'しよう'],
    pot: ['う段→え段 + る（書ける）', '去る + られる（口语里常说「食べれる」，考试要写「られる」）', '来られる（こられる）', 'できる'],
    pass: ['う段→あ段 + れる；う→わ（言う→言われる）', '去る + られる', '来られる（こられる）', 'される'],
    caus: ['う段→あ段 + せる；う→わ（買う→買わせる）', '去る + させる', '来させる（こさせる）', 'させる'],
    causpass: ['あ段 + せられる；口语可缩成「あ段 + される」（書かされる），す结尾不能缩', '去る + させられる', '来させられる（こさせられる）', 'させられる'],
    imp: ['う段→え段（書け）', '去る + ろ（食べろ）', '来い（こい）', 'しろ（书面语 せよ）'],
    proh: ['辞书形 + な（書くな）', '辞书形 + な', '来るな（くるな）', 'するな'],
    tai: ['ます形去掉ます + たい', '去る + たい', '来たい（きたい）', 'したい'],
    nagara: ['ます形去掉ます + ながら', '去る + ながら', '来ながら（きながら）', 'しながら'],
  };
  const ri = c => ({ v1: 0, v2: 1, v3k: 2, v3s: 3 }[c]);
  J.conjRule = (c, f) => (R[f] || [])[ri(c)] || '';
  const FORM = Object.fromEntries(JA.FORMS.map(([k, n]) => [k, n]));
  const CORE = ['masu', 'nai', 'te', 'ta', 'ba', 'vol', 'pot', 'pass', 'caus', 'imp'];
  const VBOOKS = ['dc2', 'c8n', 'c9', 'g1', 'g2', 'bj1', 'bj2'];
  let VERBS = null;
  async function verbs() {
    if (VERBS) return VERBS;
    const seen = new Map();
    for (const b of VBOOKS) {
      const ws = await J.loadWords(b).catch(() => []);
      for (const w of ws) {
        const c = w.c, ja = w.dict ? w.dict[0] : w.ja, kana = w.dict ? w.dict[1] : w.kana;
        if (!/^v(1|2|3k|3s)$/.test(c || '') || !/[うくぐすつぬぶむる]$/.test(kana)) continue;
        if (/[をにがへで]/.test(ja.replace(/^[^\u3400-\u9fff]*/, '')) && ja.length > 4) continue; // 「お風呂に入る」这种词组不进变形机
        const key = ja + '/' + kana; if (!seen.has(key)) seen.set(key, { s: ja, k: kana, c, zh: w.zh, b, pos: w.pos || '' });
      }
    }
    VERBS = [...seen.values()];
    return VERBS;
  }
  J.conjVerbs = verbs;
  const sayOf = r => r.s;
  /** 动画：词尾划掉、新词尾落下 */
  function machine(v, f) {
    const r = JA.conj(v, f); if (!r) return '<div class="muted">这个动词没有这种形式</div>';
    let i = 0; const a = v.s, b = r.s;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (v.c === 'v3k' && a.endsWith('来る')) i = Math.min(i, a.length - 2);
    return `<div class="machine" lang="ja"><span class="stem">${esc(a.slice(0, i))}</span><span class="old">${esc(a.slice(i))}</span><span class="arrow">→</span><span class="stem">${esc(b.slice(0, i))}</span><span class="end new">${esc(b.slice(i))}</span></div>
      ${v.c === 'v3k' || v.s !== v.k ? `<div class="muted" lang="ja" style="text-align:center">${esc(r.k)}</div>` : ''}`;
  }

  J.route('/conj', async () => {
    const vs = await verbs();
    const demo = [{ s: '書く', k: 'かく', c: 'v1' }, { s: '食べる', k: 'たべる', c: 'v2' }, { s: '来る', k: 'くる', c: 'v3k' }, { s: '勉強する', k: 'べんきょうする', c: 'v3s' }];
    return `<div class="ph"><div><div class="eyebrow">变形机 · かつよう</div><h1>动词变形：先认类别，再按规则变</h1>
      <p class="lead">日语动词的意思不变、词尾在变。会判断「这是几类动词」，所有变形就都有章可循。题目由程序现场生成，每道都能对上规则；共收录课本里的 ${vs.length} 个动词。</p></div></div>
      <div class="grid g2">${demo.map(v => `<div class="card"><div class="row between"><span class="vtype ${v.c.slice(0, 2)}">${CLS[v.c][0]}</span><span class="small muted" lang="ja">${v.s}</span></div><p class="small muted" style="margin:8px 0">${CLS[v.c][1]}</p>
        <div class="demo" data-v='${esc(JSON.stringify(v))}'>${machine(v, 'te')}</div><div class="row" style="margin-top:8px">${['masu', 'nai', 'te', 'ta', 'vol', 'pot'].map(f => `<button class="chip demo-f ${f === 'te' ? 'on' : ''}" data-f="${f}">${FORM[f]}</button>`).join('')}</div><p class="small rule" style="margin:8px 0 0;color:var(--ink-2)">${esc(J.conjRule(v.c, 'te'))}</p></div>`).join('')}</div>
      <div class="sec-title"><h2>练一练</h2><span class="ja" lang="ja">れんしゅう</span></div>
      <div class="grid g3">
        <a class="card hover mod c-fuji" href="#/conj/drill?t=cls"><div class="art">🔎</div><div><h3>判断类别</h3><p>看动词，说出是几类（帰る、入る、知る 是一类！）</p></div></a>
        ${[['te', 'て形・た形', '最常用，也最容易错'], ['masu', 'ます形', '礼貌体的基础'], ['nai', 'ない形', 'う→わ 是坑'], ['ba', '假定 ば形', ''], ['vol', '意志形', '～よう・～おう'], ['pot', '可能形', ''], ['pass', '被动形', ''], ['caus', '使役形', ''], ['mix', '全部混合', '高考语法填空常考']].map(([f, n, d]) => `<a class="card hover mod" href="#/conj/drill?f=${f}"><div class="art">⚙️</div><div><h3>${n}</h3><p>${d || '程序出题，无限练'}</p></div></a>`).join('')}
        <a class="card hover mod c-sakura" href="#/conj/adj"><div class="art">🌸</div><div><h3>形容词变形</h3><p>一类（い）和二类（な）：否定、过去、て形、副词</p></div></a>
      </div>
      <div class="sec-title"><h2>动词词典</h2><span class="sp"></span><input class="input" id="vsearch" placeholder="搜动词：汉字、假名或中文" style="max-width:280px"></div>
      <div class="wlist" id="vlist">${vs.slice(0, 60).map(vrow).join('')}</div>`;
  }, { crumb: [['变形机']], tab: 'learn' });
  const vrow = v => `<a class="wrow" href="#/conj/v/${encodeURIComponent(v.s)}/${encodeURIComponent(v.k)}/${v.c}">${J.playBtn(v.s)}<div>${J.wordHTML({ ja: v.s, kana: v.k })}</div><div class="wz">${esc(v.zh)}</div><span class="vtype ${v.c.slice(0, 2)}">${CLS[v.c][0]}</span></a>`;
  document.addEventListener('click', e => {
    const b = e.target.closest('.demo-f'); if (!b) return;
    const card = b.closest('.card'), v = JSON.parse(card.querySelector('.demo').dataset.v);
    card.querySelectorAll('.demo-f').forEach(x => x.classList.toggle('on', x === b));
    card.querySelector('.demo').innerHTML = machine(v, b.dataset.f); card.querySelector('.rule').textContent = J.conjRule(v.c, b.dataset.f);
    const r = JA.conj(v, b.dataset.f); if (r) J.say(r.s);
  });
  document.addEventListener('input', async e => {
    if (e.target.id !== 'vsearch') return;
    const q = e.target.value.trim(), vs = await verbs(), qk = JA.ime(q, true);
    J.$('#vlist').innerHTML = vs.filter(v => !q || v.s.includes(q) || v.k.includes(qk) || (v.zh || '').includes(q)).slice(0, 60).map(vrow).join('');
  });
  J.route('/conj/v/:s/:k/:c', (p) => {
    const v = { s: p.s, k: p.k, c: p.c };
    J.crumb([['变形机', '#/conj'], [v.s]]);
    return `<div class="ph"><div><div class="eyebrow">${CLS[v.c] ? CLS[v.c][0] : ''}</div><h1>${J.wordHTML({ ja: v.s, kana: v.k })}</h1><p class="lead">${CLS[v.c] ? CLS[v.c][1] : ''}</p></div><a class="btn shu" href="#/conj/drill?f=mix&only=${encodeURIComponent(v.s + '/' + v.k + '/' + v.c)}">只练这个词</a></div>
      <div class="tablewrap"><table class="ctable"><tr><th>形式</th><th>变形</th><th>读音</th><th>规则</th><th></th></tr>
      ${JA.FORMS.map(([f, n]) => { const r = JA.conj(v, f); return r ? `<tr><th>${n}</th><td class="ja" lang="ja">${esc(r.s)}</td><td lang="ja" class="muted">${esc(r.k)}</td><td class="small">${esc(J.conjRule(v.c, f))}</td><td>${J.playBtn(r.s)}</td></tr>` : ''; }).join('')}</table></div>`;
  }, { crumb: [['变形机', '#/conj']], tab: 'learn' });

  /* ---------- 出题 ---------- */
  J.route('/conj/drill', async (p, main) => {
    const vs = await verbs(), f0 = p.q.f || 'mix';
    let pool = vs;
    if (p.q.only) { const [s, k, c] = p.q.only.split('/'); pool = [{ s, k, c, zh: '' }]; }
    const items = [];
    if (p.q.t === 'cls') {
      // 判断类别：故意多放「像二类的一类动词」
      const tricky = pool.filter(v => v.c === 'v1' && /[いきしちにひみりえけせてねへめれ]る$/.test(v.k));
      const list = J.shuffle(J.sample(tricky, 4).concat(J.sample(pool, 8))).slice(0, 10);
      for (const v of list) items.push({ id: 'cv:' + v.s, dim: 'cls', kind: 'choice', ask: '这个动词是几类？', prompt: `<div class="q-mid">${J.wordHTML({ ja: v.s, kana: v.k })}</div><div class="muted">${esc(v.zh || '')}</div>`,
        options: [['v1', '一类（五段）'], ['v2', '二类（一段）'], ['v3', '三类（来る・する）']].map(([val, html]) => ({ html, val })), answer: v.c.startsWith('v3') ? 'v3' : v.c, cat: 'conj',
        why: `${CLS[v.c][0]}。${v.c === 'v1' && /[いきしちにひみりえけせてねへめれ]る$/.test(v.k) ? '看起来像二类，但它是<b>一类</b>的例外：ます形是「' + esc(JA.conj(v, 'masu').s) + '」。这类词要单独记：帰る 入る 走る 知る 切る 要る……' : CLS[v.c][1]}`, after: () => J.say(v.s) });
      return J.runQuiz(main, { items, back: '#/conj', mod: 'conj', again: () => J.render() });
    }
    for (let i = 0; i < 12; i++) {
      const v = J.pick(pool), f = f0 === 'mix' ? J.pick(CORE.concat(['masen', 'mashita', 'tara', 'causpass', 'tai'])) : (f0 === 'te' ? J.pick(['te', 'ta']) : f0);
      // 可能/命令/意志/使役/被动只给「有意志的动作」出题：自动词（如 曇る、止む）不出，常用动词表里的除外
      if (/^(pot|imp|vol|caus|causpass|pass)$/.test(f) && /自/.test(v.pos || '') && v.b !== 'dc2' && !p.q.only) { i--; continue; }
      const r = JA.conj(v, f); if (!r) { i--; continue; }
      const acc = [r.k];
      if (f === 'causpass' && v.c === 'v1' && !v.k.endsWith('す')) { const sh = JA.conj(v, 'caus'); acc.push(sh.s.replace(/せる$/, 'される'), sh.k.replace(/せる$/, 'される')); }
      items.push({ id: `cf:${f}`, dim: v.c, kind: 'input', ask: `变成「<b>${FORM[f]}</b>」`, prompt: `<div class="q-mid">${J.wordHTML({ ja: v.s, kana: v.k })}</div><div class="row" style="justify-content:center"><span class="vtype ${v.c.slice(0, 2)}">${f0 === 'mix' ? '？类动词' : CLS[v.c][0]}</span><span class="muted small">${esc(v.zh || '')}</span></div>`,
        answer: r.s, accept: acc, answerShow: r.s + (r.s !== r.k ? `（${r.k}）` : ''), hint: '规则：' + J.conjRule(v.c, f), ph: '输入变形（假名也行）',
        cat: 'conj', why: `${CLS[v.c][0]}·${FORM[f]}：${esc(J.conjRule(v.c, f))}`, after: ok => { J.say(r.s); if (ok) J.store.up('conj', {}, o => (o.ok = (o.ok || 0) + 1, o)); } });
    }
    J.runQuiz(main, { items, back: '#/conj', mod: 'conj', again: () => J.render() });
  }, { crumb: [['变形机', '#/conj'], ['练习']], tab: 'learn' });

  /* ---------- 形容词 ---------- */
  const ABOOKS = ['c8n', 'c9', 'g1', 'g2', 'bj1', 'bj2'];
  async function adjs() { const out = new Map(); for (const b of ABOOKS) for (const w of await J.loadWords(b).catch(() => [])) if ((w.c === 'a1' && /い$/.test(w.kana)) || w.c === 'a2') out.set(w.ja, { s: w.ja.replace(/[（(].*$/, ''), k: w.kana, c: w.c, zh: w.zh }); return [...out.values()].filter(a => a.s && !/[～〜]/.test(a.s)); }
  const AF = Object.fromEntries(JA.AFORMS);
  J.route('/conj/adj', async (p, main) => {
    const as = await adjs();
    if (p.q.go) {
      const items = [];
      for (let i = 0; i < 12; i++) {
        const a = J.pick(as), f = J.pick(['neg', 'past', 'pastneg', 'te', 'adv', 'noun', 'sou', 'ba']), r = JA.aconj(a, f);
        const rule = a.c === 'a1' ? { neg: 'い→くない', past: 'い→かった', pastneg: 'い→くなかった', te: 'い→くて', adv: 'い→く', noun: 'い→さ', sou: 'い→そう（いい→よさそう，ない→なさそう）', ba: 'い→ければ' }[f] : { neg: '+ではない（じゃない）', past: '+だった', pastneg: '+ではなかった', te: '+で', adv: '+に', noun: '+さ', sou: '+そう', ba: '+なら' }[f];
        items.push({ id: 'af:' + f, dim: a.c, kind: 'input', ask: `变成「<b>${AF[f]}</b>」`, prompt: `<div class="q-mid">${J.wordHTML({ ja: a.s, kana: a.k })}</div><div class="row" style="justify-content:center"><span class="vtype ${a.c === 'a1' ? 'v1' : 'v2'}">${a.c === 'a1' ? '一类形容词（い）' : '二类形容词（な）'}</span><span class="small muted">${esc(a.zh)}</span></div>`,
          answer: r.s, accept: [r.k, ...(a.c === 'a2' && /ではな/.test(r.s) ? [r.s.replace('では', 'じゃ'), r.k.replace('では', 'じゃ')] : [])], answerShow: r.s, cat: 'conj', why: `${a.c === 'a1' ? '一类' : '二类'}形容词${AF[f]}：${rule}${/^(いい|良い)$/.test(a.s) ? '。注意「いい」变形时用「よい」：よくない、よかった' : ''}`, after: () => J.say(r.s) });
      }
      return J.runQuiz(main, { items, back: '#/conj/adj', mod: 'conj', again: () => J.render() });
    }
    const demo = [{ s: '高い', k: 'たかい', c: 'a1' }, { s: 'いい', k: 'いい', c: 'a1' }, { s: '静か', k: 'しずか', c: 'a2' }];
    return `<div class="ph"><div><div class="eyebrow">形容词变形</div><h1>一类（い）形容词 · 二类（な）形容词</h1><p class="lead">课本里的叫法：一类形容词＝イ形容词，二类形容词＝ナ形容词（形容动词）。<b>きれい、有名、嫌い</b>虽然以「い」结尾，却是二类；<b>いい</b>变形时用「よい」。</p></div><a class="btn shu" href="#/conj/adj?go=1">开始练习</a></div>
      <div class="tablewrap"><table class="ctable"><tr><th>形式</th>${demo.map(a => `<th lang="ja">${a.s}</th>`).join('')}</tr>${JA.AFORMS.map(([f, n]) => `<tr><th>${n}</th>${demo.map(a => `<td class="ja" lang="ja">${esc(JA.aconj(a, f).s)}</td>`).join('')}</tr>`).join('')}</table></div>
      <p class="small muted" style="margin-top:12px">本站收录课本里的形容词 ${as.length} 个。</p>`;
  }, { crumb: [['变形机', '#/conj'], ['形容词']], tab: 'learn' });
})();
