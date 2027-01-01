/* 发音实验室：拍、长音、促音、拗音、清浊、声调；四种声音的听辨训练（HVPT）；跟读录音和原声比音高曲线 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, VO = ['N', 'K', 'N2', 'K2'];
  const need = () => J.need('data/sound.js', 'data/audio-sound.js', 'data/f0-sound.js', 'js/pitch.js');
  const W = a => ({ ja: a[0], kana: a[1], zh: a[2], acc: a[3] });
  const ORDER = [['mora', '⏱️', '拍：日语的节奏', '每个假名差不多一样长；っ ん ー 也各占一拍'], ['long', '〰️', '长音', 'おばさん ≠ おばあさん'], ['sokuon', '⏸️', '促音', 'きて ≠ きって'], ['yoon', '🔗', '拗音', 'きゃく 是两拍，不是 きやく 三拍'], ['voicing', '🎚️', '清音和浊音', 'てんき ≠ でんき'], ['pitch', '📈', '声调（高低）', 'あめ（雨）↘ ≠ あめ（糖）↗'], ['shadow', '🎙️', '跟读对比', '录下自己，和原声比高低曲线']];
  J.route('/sound', async () => {
    await need();
    const pass = J.store.get('sound', {});
    return `<div class="ph"><div><div class="eyebrow">发音实验室 · はつおん</div><h1>中国学生最容易错的六件事</h1>
      <p class="lead">普通话区分「送气/不送气」和「四声」，日语区分「清/浊」「长/短」和「高/低」。这些差别要靠耳朵先听出来，再练嘴。每组词都请四个不同的声音来念——听过不同的人，耳朵才真的分得清。</p></div></div>
      <div class="grid g3">${ORDER.map(([id, ic, n, d]) => `<a class="card hover mod" href="#/sound/${id}"><div class="art">${ic}</div><div><h3>${n}</h3><p>${d}</p>${pass[id] ? `<div class="meta"><span class="chip matcha">听辨 ${pass[id]}%</span></div>` : ''}</div></a>`).join('')}</div>
      <div class="tip" style="margin-top:20px">📌 资料来源：长音、促音练习和「日语语序」见《日语基础知识总结 1》；声调数字（⓪①②…）和课本生词表的标法一致。</div>`;
  }, { crumb: [['发音实验室']], tab: 'learn' });

  J.route('/sound/mora', async () => {
    await need();
    return `<div class="ph"><div><div class="eyebrow">拍 · モーラ</div><h1>日语按「拍」数节奏</h1><p class="lead">一个假名一拍；拗音（きゃ）合起来一拍；促音 っ、拨音 ん、长音 ー 自己各占一拍。点一个词，跟着方块一拍一拍地读。</p></div></div>
      <div class="grid g2">${J.SOUND.mora.map(m => `<div class="card mora-card" data-m="${esc(m)}"><div class="row between"><b lang="ja" style="font-size:22px">${esc(m)}</b><span class="chip ai">${JA.morae(m).length} 拍</span></div>
        <div class="mora" style="margin-top:10px">${JA.morae(m).map(x => `<b class="${/^[っんー]$/.test(x) ? 'sp' : ''}" lang="ja">${x}</b>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn ghost sm play-mora">▶ 跟着拍子读</button></div></div>`).join('')}</div>
      <div class="sec-title"><h2>数一数有几拍</h2></div><a class="btn shu" href="#/sound/q/mora">开始 10 题</a>`;
  }, { crumb: [['发音实验室', '#/sound'], ['拍']], tab: 'learn' });
  document.addEventListener('click', async e => {
    const b = e.target.closest('.play-mora'); if (!b) return;
    const card = b.closest('.mora-card'), m = card.dataset.m, bs = [...card.querySelectorAll('.mora b')];
    const url = J.audioUrl(m, 'N'); const dur = (J.AUD[J.audioKey(m, 'N')] || 1200);
    J.say(m, { rate: 0.8 });
    const per = Math.max(180, (dur / 0.8 - 500) / bs.length);
    for (const x of bs) { x.classList.add('on'); await J.sleep(per); x.classList.remove('on'); }
    void url;
  });


  J.route('/sound/:set', async (p) => {
    await need();
    if (p.set === 'shadow') return shadowPage();
    const S = J.SOUND[p.set]; if (!S) return '<div class="empty">没有这一组</div>';
    J.crumb([['发音实验室', '#/sound'], [S.t]]);
    return `<div class="ph"><div><div class="eyebrow">发音实验室</div><h1>${S.t}</h1><p class="lead">${esc(S.d)}</p></div><a class="btn shu lg" href="#/sound/q/${p.set}">🎧 听辨测试</a></div>
      <div class="grid g2">${S.pairs.map(([a, b]) => `<div class="card"><div class="pair">${[a, b].map(x => { const w = W(x); return `<div style="text-align:center">${J.wordHTML(w)}<div class="muted small">${esc(w.zh)}${w.acc !== '' ? ` · ${w.acc} 型` : ''}</div>
        <div class="row" style="justify-content:center;margin-top:6px">${VO.map(v => `<button class="icon-btn play" data-say="${esc(w.ja)}" data-v="${v}" title="${J.VOICES[v]}">${{ N: '👩', K: '👨', N2: '👧', K2: '👦' }[v]}</button>`).join('')}</div></div>`; }).join('<div style="flex:0;align-self:center;color:var(--ink-3)">vs</div>')}</div></div>`).join('')}</div>
      <p class="small muted" style="margin-top:14px">👩 七海　👨 圭太　👧 少女声　👦 少年声（都是神经网络合成语音）。先每个词点四种声音听一遍，再做测试。</p>`;
  }, { crumb: [['发音实验室', '#/sound']], tab: 'learn' });

  J.route('/sound/q/:set', async (p, main) => {
    await need();
    const items = [];
    if (p.set === 'mora') {
      for (const m of J.shuffle(J.SOUND.mora.concat(J.SOUND.long.pairs.flat().map(x => x[1]))).slice(0, 10)) {
        const n = JA.morae(m).length;
        items.push({ id: 'snd:mora', dim: 'l', kind: 'choice', ask: '这个词有几拍？', prompt: `<div class="q-mid" lang="ja">${esc(m)}</div>`, say: m, options: J.uniq([n, n - 1, n + 1, n + 2].filter(x => x > 0)).slice(0, 4).sort((a, b) => a - b).map(x => ({ html: x + ' 拍', val: x })), answer: n, cat: 'long',
          why: `<div class="mora">${JA.morae(m).map(x => `<b class="${/^[っんー]$/.test(x) ? 'sp' : ''}" lang="ja">${x}</b>`).join('')}</div>` });
      }
    } else {
      const S = J.SOUND[p.set];
      for (let i = 0; i < 12; i++) {
        const pair = J.pick(S.pairs), t = J.pick([0, 1]), w = W(pair[t]), v = VO[i % 4];
        items.push({ id: 'snd:' + p.set, dim: 'l', kind: 'choice', ask: `听到的是哪一个？（${J.VOICES[v]}）`, say: w.ja, v,
          options: pair.map(x => ({ html: `${J.wordHTML(W(x))}<div class="small muted" style="font-family:var(--font-ui)">${esc(x[2])}</div>`, val: x[0] + '|' + x[2], ja: true })), answer: w.ja + '|' + w.zh,
          cat: { long: 'long', sokuon: 'sokuon', yoon: 'yoon', voicing: 'voicing', pitch: 'pitch' }[p.set], why: `是「<b lang="ja">${esc(w.kana)}</b>」${esc(w.zh)}。${p.set === 'pitch' ? '看假名上的高低线。' : ''}` });
      }
    }
    J.runQuiz(main, { items, back: '#/sound/' + p.set, mod: 'sound', again: () => J.render(),
      onDone: r => J.store.up('sound', {}, o => { o[p.set] = J.pct(r.ok, r.ok + r.no); o.pass = ['long', 'sokuon', 'voicing'].filter(k => o[k] >= 80).length; return o; }) });
  }, { crumb: [['发音实验室', '#/sound'], ['听辨']], tab: 'learn' });

  /* ---------- 跟读对比 ---------- */
  function shadowPage() {
    J.crumb([['发音实验室', '#/sound'], ['跟读对比']]);
    const words = [];
    for (const k of ['pitch', 'long', 'voicing']) for (const pr of J.SOUND[k].pairs) for (const x of pr) words.push(W(x));
    const list = J.uniq(words.map(w => [w.ja, w.kana, w.zh, w.acc].join('|'))).map(s => { const [ja, kana, zh, acc] = s.split('|'); return { ja, kana, zh, acc }; });
    setTimeout(() => pickShadow(list[0], false), 0);
    const onPick = e => { const b = e.target.closest('.sh-pick'); if (b) pickShadow(list[+b.dataset.i], true); };
    document.addEventListener('click', onPick); J.onLeave(() => document.removeEventListener('click', onPick));
    return `<div class="ph"><div><div class="eyebrow">跟读 · シャドーイング</div><h1>录下自己，和原声比「高低」</h1><p class="lead">蓝线是原声的音高，橙线是你的。男女声音本来高低不同，所以比的是<b>走势</b>：哪里升、哪里降。分数是两条曲线走势的相似度。</p></div></div>
      <div class="grid g2">
        <div class="card stack"><div class="row between"><div id="sh-word"></div><div class="row">${J.playBtn('あ', 'N', 'sh-play')}<button class="btn shu rec-btn" id="sh-rec">🎙 录音</button></div></div>
          <canvas class="f0" id="sh-cv"></canvas><div class="row between"><span class="small muted"><b style="color:#2d5b88">━</b> 原声　<b style="color:#e9a62c">━</b> 我</span><span id="sh-score" class="chip"></span></div><audio id="sh-me" controls class="hide" style="width:100%"></audio></div>
        <div class="card"><h3>选一个词</h3><div class="wlist" style="max-height:440px;overflow:auto">${list.map((w, i) => `<button class="wrow sh-pick" data-i="${i}" style="text-align:left;grid-template-columns:1fr auto">${J.wordHTML(w)}<span class="small muted">${esc(w.zh)}</span></button>`).join('')}</div></div>
      </div>`;
  }
  function pickShadow(w, play) {
    const box = J.$('#sh-word'); if (!box) return;
    box.innerHTML = J.wordHTML(w) + `<div class="small muted">${esc(w.zh)}</div>`;
    const pb = J.$('.sh-play'); pb.dataset.say = w.ja;
    const ref = (J.F0 || {})[J.audioKey(w.ja, 'N')] || [];
    J.drawF0(J.$('#sh-cv'), ref, null); J.$('#sh-score').textContent = '先听，再录';
    J.recButton(J.$('#sh-rec'), r => {
      J.drawF0(J.$('#sh-cv'), ref, r.f0); const sc = J.f0Score(ref, r.f0);
      const el = J.$('#sh-score'); el.textContent = sc == null ? '没听清，靠近麦克风再试一次' : `走势相似度 ${sc}`;
      el.className = 'chip ' + (sc >= 75 ? 'matcha' : sc >= 55 ? 'yamabuki' : 'shu');
      const au = J.$('#sh-me'); if (r.url) { au.src = r.url; au.classList.remove('hide'); }
      J.log({ m: 'sound', id: 'shadow:' + w.ja, d: 's', ok: sc >= 60, sc });
    });
    if (play) J.say(w.ja, { btn: pb });
  }
})();
