/* 五十音练习：听音选字、看字选音、平片配对、形近字、快测跳级、描写闯关 */
(function () {
  'use strict';
  const J = window.J, K = () => J.KANA;
  const { chars, kid, romaOf } = J.kanaUtil;
  const SIMILAR = ['ぬめ', 'ねれわ', 'はほ', 'さち', 'きさ', 'るろ', 'いり', 'あお', 'こに', 'シツ', 'ソン', 'クケタ', 'ウワフ', 'アマ', 'コユ', 'チテ', 'ノメ', 'ヌス', 'シミ', 'ラヲ'];
  const VOICED = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
  const isVoicePair = (a, b) => { a = JA.toHira(a); b = JA.toHira(b); return VOICED[a] === b || VOICED[b] === a; };
  const pool = (set, kata) => chars(set, kata).filter(c => set !== 'daku' || !/[ぢづヂヅ]/.test(c));
  function build(mode, set, kata) {
    const P = pool(set, kata), n = mode === 'test' ? 20 : 10;
    const targets = J.sample(mode === 'test' ? pool('seion', kata).concat(J.sample(pool('daku', kata), 4)) : P, n);
    return targets.map((ch, i) => {
      const m = mode === 'test' ? (i % 2 ? 'listen' : 'read') : mode;
      if (m === 'listen') {
        const near = P.filter(c => c !== ch && (isVoicePair(c, ch) || romaOf(c)[0] === romaOf(ch)[0] || romaOf(c).slice(-1) === romaOf(ch).slice(-1)));
        return { id: kid(ch), dim: 'l', kind: 'choice', ask: '听一听，是哪个假名？', say: ch, v: i % 2 ? 'K' : 'N', options: J.makeOpts(ch, near.length >= 3 ? near : P).map(c => ({ html: c, val: c, ja: true })), answer: ch,
          catOf: v => isVoicePair(v, ch) ? 'voicing' : (ch.length > 1 || (v && v.length > 1)) ? 'yoon' : 'kana', why: `<span lang="ja">${ch}</span> 读 <b>${romaOf(ch)}</b>` };
      }
      if (m === 'read') {
        return { id: kid(ch), dim: 'r', kind: 'choice', ask: '这个假名怎么读？', prompt: `<div class="q-big" lang="ja">${ch}</div>`, options: J.makeOpts(ch, P).map(c => ({ html: romaOf(c), val: romaOf(c) })), answer: romaOf(ch), cat: 'kana',
          after: () => J.say(ch), why: K()[ch] && K()[ch].o ? `字源：<span lang="ja">${K()[ch].o}</span> → <span lang="ja">${ch}</span>` : '' };
      }
      if (m === 'pair') {
        const other = kata ? JA.toHira(ch) : JA.toKata(ch), op = P.map(c => kata ? JA.toHira(c) : JA.toKata(c));
        return { id: kid(ch), dim: 'r', kind: 'choice', ask: `找出对应的${kata ? '平' : '片'}假名`, prompt: `<div class="q-big" lang="ja">${ch}</div>`, options: J.makeOpts(other, op).map(c => ({ html: c, val: c, ja: true })), answer: other, cat: 'kana', after: () => J.say(ch) };
      }
      const grp = SIMILAR.find(g => g.includes(ch)) || J.pick(SIMILAR.filter(g => kata ? /[ァ-ン]/.test(g) : /[ぁ-ん]/.test(g)));
      const t = grp.includes(ch) ? ch : J.pick([...grp]);
      return { id: kid(t), dim: 'r', kind: 'choice', ask: `听音或看罗马字 <b>${romaOf(t)}</b>，选出正确的字`, say: t, options: J.shuffle([...grp]).map(c => ({ html: c, val: c, ja: true })), answer: t, cat: 'kana',
        why: `注意区分：${[...grp].map(c => `<span lang="ja" style="font-size:20px">${c}</span> ${romaOf(c)}`).join('　')}` };
    });
  }
  J.route('/kana/q/:mode', (p, main) => {
    const set = p.q.s || 'seion', kata = p.q.k === '1', back = `#/kana?s=${set}&k=${kata ? 1 : 0}`;
    if (p.mode === 'trace') return traceRun(main, set, kata, back);
    J.runQuiz(main, { items: build(p.mode, set, kata), back, mod: 'kana', again: () => J.render(), onDone: r => {
      if (p.mode === 'test' && r.ok / (r.ok + r.no) >= 0.9) { pool('seion', kata).forEach(c => { J.fsrs.grade(kid(c), 'r', 3); J.fsrs.grade(kid(c), 'l', 3); }); J.toast('快测通过！清音已标记为掌握，可以直接去学单词和课文了 🎉', 4000); }
    } });
  }, { crumb: [['五十音馆', '#/kana'], ['练习']], tab: 'learn' });
  function traceRun(main, set, kata, back) {
    const list = J.sample(pool(set === 'yoon' ? 'seion' : set, kata).filter(c => K()[c] && K()[c].st), 6); let i = 0;
    const step = () => {
      if (i >= list.length) { main.innerHTML = `<div class="quiz"><div class="q-card result"><div class="score">✍️ ${list.length}</div><p>写完 ${list.length} 个假名，手比眼睛记得牢。</p><div class="row" style="justify-content:center"><a class="btn ghost" href="#/kana/q/trace?s=${set}&k=${kata ? 1 : 0}&r=${Date.now()}">再写一组</a><a class="btn" href="${back}">完成</a></div></div></div>`; return; }
      const ch = list[i];
      main.innerHTML = `<div class="quiz"><div class="q-head"><a class="icon-btn" href="${back}">✕</a><div class="bar"><i style="width:${J.pct(i, list.length)}%"></i></div><span class="small muted">${i + 1}/${list.length}</span></div>
        <div class="q-card"><div class="q-prompt">照着笔顺写「<b lang="ja">${ch}</b>」（${romaOf(ch)}），从红点起笔</div><div class="row" style="justify-content:center"><div class="stroke-box" id="tr" style="width:min(300px,78vw)"></div></div>
        <div class="row" style="justify-content:center;margin-top:14px">${J.playBtn(ch)}<button class="btn ghost sm" id="show">看笔顺</button><button class="btn ghost sm" id="skip">跳过</button></div></div></div>`;
      J.tracer(main.querySelector('#tr'), K()[ch].st, () => { J.fsrs.grade(kid(ch), 'w', 3); J.log({ m: 'kana', id: kid(ch), d: 'w', ok: true }); J.say(ch); setTimeout(() => { i++; step(); }, 900); });
      main.querySelector('#show').onclick = () => J.kanaSheet(ch);
      main.querySelector('#skip').onclick = () => { i++; step(); };
    };
    step();
  }
})();
