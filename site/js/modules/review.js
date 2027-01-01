/* 今日复习：把所有到期的卡片（单词四项、假名、汉字、语法、变形、发音）混在一起出题。交错练习比按类分开练记得更牢。 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  const WB = ['c8n', 'c9', 'g1', 'g2', 'bj1', 'bj2', 'bj3', 'bj4', 'dc1', 'dc2'];
  async function wordIndex() { const m = new Map(), all = []; for (const b of WB) { const ws = await J.loadWords(b).catch(() => []); for (const w of ws) if (!m.has(w.id)) { m.set(w.id, w); all.push(w); } } return { m, all }; }
  function kanaItem(id, dim) {
    const h = id.slice(2).replace('@k', ''), ch = id.endsWith('@k') ? JA.toKata(h) : h, ro = JA.romaji(h);
    const pool = J.kanaUtil.chars('seion', id.endsWith('@k'));
    if (dim === 'l') return { id, dim, kind: 'choice', ask: '听一听，是哪个假名？', say: ch, options: J.makeOpts(ch, pool).map(c => ({ html: c, val: c, ja: true })), answer: ch, cat: 'kana' };
    return { id, dim: dim === 'w' ? 'r' : dim, kind: 'choice', ask: '这个假名怎么读？', prompt: `<div class="q-big" lang="ja">${ch}</div>`, options: J.makeOpts(ch, pool).map(c => ({ html: JA.romaji(JA.toHira(c)), val: JA.romaji(JA.toHira(c)) })), answer: ro, cat: 'kana', after: () => J.say(ch) };
  }
  J.route('/review', async (p, main) => {
    const due = J.fsrs.due(), st = J.fsrs.stats();
    if (!p.q.go) {
      const by = {}; for (const [k] of due) { const t = k.split(':')[0]; by[t] = (by[t] || 0) + 1; }
      const names = { rq: '真题', gk: '高考句型', w: '单词', k: '假名', ff: '同形异义词', kf: '汉字字形', kr: '音读', pt: '助词', cf: '动词变形', af: '形容词变形', cv: '动词类别', snd: '发音听辨', dict: '听写', L: '课文' };
      return `<div class="ph"><div><div class="eyebrow">今日复习 · ふくしゅう</div><h1>${due.length ? `有 ${due.length} 项快忘了` : '今天没有要复习的 🎉'}</h1>
        <p class="lead">复习时间按 FSRS 算法排：每次答完，系统估算你还能记住多久，在快要忘的时候再问你。所以「到期」的才出现，不到期的不用管。</p></div>${due.length ? `<a class="btn shu lg" href="#/review?go=1">开始复习（最多 20 项）</a>` : ''}</div>
        <div class="grid g4"><div class="card"><div class="small muted">记忆卡片</div><div style="font-size:30px;font-weight:700">${st.cards}</div></div><div class="card"><div class="small muted">今天到期</div><div style="font-size:30px;font-weight:700;color:var(--shu)">${st.due}</div></div>
          <div class="card"><div class="small muted">牢固（能记 3 周以上）</div><div style="font-size:30px;font-weight:700;color:var(--matcha)">${st.mature}</div></div><div class="card"><div class="small muted">还在巩固</div><div style="font-size:30px;font-weight:700">${st.young}</div></div></div>
        ${Object.keys(by).length ? `<div class="sec-title"><h2>到期的内容</h2></div><div class="row">${Object.entries(by).map(([t, n]) => `<span class="chip">${names[t] || t} ${n}</span>`).join('')}</div>` : ''}
        ${!st.cards ? `<div class="empty"><span class="big">🌱</span>还没有记忆卡片。先去 <a href="#/kana">五十音馆</a> 或 <a href="#/words">单词屋</a> 学一点，学过的内容会自动进入复习。</div>` : ''}`;
    }
    const { m } = await wordIndex();
    await J.loadKanji().catch(() => 0);
    if (due.some(([k]) => k.startsWith('rq:'))) await J.opt('data/exam.js');
    const RQ = new Map(((J.EXAM || {}).real || []).map(q => ['rq:' + q.id, q]));
    const items = [];
    for (const [key, c] of due.slice(0, 40)) {
      if (items.length >= 20) break;
      const [id, dim] = key.split('|');
      if (id.startsWith('w:')) { const w = m.get(id); if (w) items.push(...J.wordItems([w], [...m.values()].slice(0, 3000), dim)); }
      else if (id.startsWith('k:')) items.push(kanaItem(id, dim));
      else if (id.startsWith('gk:') && J.gkItem) { const it = await J.gkItem(id); if (it) items.push(it); }
      else if (RQ.has(id)) { const q = RQ.get(id); items.push({ id, dim: 'r', kind: 'choice', ask: '错过的真题 · ' + esc(q.src), prompt: `<div class="q-mid" lang="ja" style="font-size:21px;text-align:left">${JA.ruby(q.q, esc).replace(/\n/g, '<br>')}</div>`, options: q.o.map((o, i) => ({ html: `${'ABCD'[i]}. ${JA.ruby(o, esc)}`, val: 'ABCD'[i], ja: true })), answer: q.a, cat: q.c }); }
      // 其他类型（变形、助词、发音……）属于「技能」：直接去对应模块练，这里给出入口
    }
    const skills = due.filter(([k]) => !/^(w|k|rq|gk):/.test(k)).map(([k]) => k.split(':')[0]);
    if (!items.length) {
      return `<div class="empty"><span class="big">🧩</span>到期的是技能类练习：${J.uniq(skills).map(s => ({ cf: '<a href="#/conj/drill?f=mix">动词变形</a>', af: '<a href="#/conj/adj?go=1">形容词变形</a>', cv: '<a href="#/conj/drill?t=cls">动词类别</a>', pt: '<a href="#/grammar">助词</a>', snd: '<a href="#/sound">发音听辨</a>', ff: '<a href="#/kanji/q/ff">同形异义词</a>', kf: '<a href="#/kanji/q/forms">字形</a>', kr: '<a href="#/kanji/q/rules">音读</a>' }[s] || s)).join('、')}</div>`;
    }
    J.runQuiz(main, { items: J.shuffle(items), back: '#/review', mod: 'review', again: () => J.go('#/review?go=1&r=' + Date.now()), onDone: () => { if (skills.length) J.toast(`还有 ${skills.length} 项技能练习到期，回到复习页看看`, 3500); } });
  }, { crumb: [['今日复习']], tab: 'review' });
})();
