/* 五十音馆：假名表、字源动画、笔顺动画、描写（逐笔判断）、听音选字、看字选音、形近假名、快测跳级 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, K = () => J.KANA;
  const kid = ch => 'k:' + JA.toHira(ch) + (ch !== JA.toHira(ch) ? '@k' : '');
  const SETS = {
    seion: { name: '清音', rows: JA.ROWS },
    daku: { name: '浊音 · 半浊音', rows: JA.DAKU },
    yoon: { name: '拗音', rows: JA.YOON.map(([k, ks, rs]) => [k, '', ks, rs]) },
  };
  const romaOf = ch => JA.romaji(JA.toHira(ch));
  /** 一组假名（按当前字表 + 平/片） */
  function chars(set, kata) { const o = []; for (const [, , ks] of SETS[set].rows) ks.forEach(k => { if (k) o.push(kata ? JA.toKata(k) : k); }); return o; }

  J.route('/kana', (p) => {
    const kata = p.q.k === '1', set = p.q.s || 'seion';
    const S = SETS[set], cols = set === 'yoon' ? 3 : 5;
    const all = chars('seion', false), lv3 = all.filter(c => J.level(kid(c), ['r', 'l']) >= 2).length;
    const grid = S.rows.map(([, , ks, rs]) => ks.map((k, i) => {
      if (!k) return '<div class="kana-cell empty"></div>';
      const ch = kata ? JA.toKata(k) : k, lv = J.level(kid(ch), ['r', 'l']);
      return `<button class="kana-cell lv${lv}" data-k="${ch}" title="${rs[i]}"><span class="kc" lang="ja">${ch}</span><span class="kr">${rs[i]}</span>${lv ? `<span class="lv">${J.dots(lv)}</span>` : ''}</button>`;
    }).join('')).join('');
    return `<div class="ph"><div><div class="eyebrow">五十音馆 · ごじゅうおん</div><h1>假名是日语的「字母」</h1>
      <p class="lead">日语用三种字：平假名、片假名、汉字。平假名来自汉字的<b>草书</b>，片假名来自汉字的<b>一部分</b>——你认识的汉字就是记假名的钥匙。点任意一个假名看字源动画和笔顺。</p></div>
      <div class="row"><div class="ring" style="--p:${J.pct(lv3, all.length)}"><span>${J.pct(lv3, all.length)}%</span></div><div class="small muted">平假名清音<br>已记得 ${lv3}/${all.length}</div></div></div>
      <div class="row between" style="margin-bottom:14px"><div class="seg">${Object.entries(SETS).map(([k, v]) => `<button class="${k === set ? 'on' : ''}" data-set="${k}">${v.name}</button>`).join('')}</div>
      <div class="seg"><button class="${!kata ? 'on' : ''}" data-kata="0">平假名 <span lang="ja">あ</span></button><button class="${kata ? 'on' : ''}" data-kata="1">片假名 <span lang="ja">ア</span></button></div></div>
      <div class="kana-grid ${cols === 3 ? 'cols-3' : ''}" id="kgrid">${grid}</div>
      <div class="sec-title"><h2>练一练</h2><span class="ja" lang="ja">れんしゅう</span></div>
      <div class="grid g3">
        ${[['listen', '🎧', '听音选字', '听读音，选出假名。两种声音轮流读'], ['read', '👀', '看字选音', '看假名，选出读音'], ['trace', '✍️', '描一描', '照着笔顺写，一笔一笔判断'], ['pair', '🔀', '平片配对', `看${kata ? '片' : '平'}假名，选对应的${kata ? '平' : '片'}假名`], ['similar', '🧐', '形近字辨析', 'ぬ/め、ね/れ/わ、シ/ツ、ソ/ン……'], ['test', '🚀', '快测跳级', '20 题，九成以上直接标记为已掌握']]
          .map(([m, i, n, d]) => `<a class="card hover mod" href="#/kana/q/${m}?s=${set}&k=${kata ? 1 : 0}"><div class="art">${i}</div><div><h3>${n}</h3><p>${d}</p></div></a>`).join('')}
      </div>
      <div class="tip" style="margin-top:20px">💡 学习顺序建议：每天一两行（例如 あ行、か行），先看字源→听→描→练，第二天复习再学新的。罗马字只是拐杖，记住假名后就可以在「注音」按钮里慢慢关掉。</div>`;
  }, { crumb: [['五十音馆']], tab: 'learn' });
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-set]'), k = e.target.closest('[data-kata]'), c = e.target.closest('#kgrid [data-k]');
    if (!s && !k && !c) return;
    const q = new URLSearchParams((location.hash.split('?')[1]) || '');
    if (s) { q.set('s', s.dataset.set); J.go('#/kana?' + q); }
    if (k) { q.set('k', k.dataset.kata); J.go('#/kana?' + q); }
    if (c) J.kanaSheet(c.dataset.k);
  });

  /* ---------- 笔顺动画与描写（KanjiVG 坐标 109×109） ---------- */
  J.strokeSvg = (paths, cls = '') => `<svg viewBox="0 0 109 109" class="${cls}"><g class="ghost">${paths.map(d => `<path d="${d}"/>`).join('')}</g><g class="ink">${paths.map(d => `<path d="${d}"/>`).join('')}</g></svg>`;
  J.animateStrokes = async function (box, paths, speed = 1) {
    box.innerHTML = J.strokeSvg(paths); const ink = [...box.querySelectorAll('.ink path')];
    const token = box._tok = Math.random();
    ink.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.stroke = 'var(--ink)'; });
    for (let i = 0; i < ink.length; i++) {
      if (box._tok !== token || !box.isConnected) return;
      const p = ink[i], L = p.getTotalLength(), dur = Math.max(260, L * 9) / speed;
      p.style.stroke = 'var(--shu)';
      p.style.transition = `stroke-dashoffset ${dur}ms ease-in-out`; void p.getBoundingClientRect(); p.style.strokeDashoffset = 0;
      await J.sleep(dur + 120); p.style.stroke = 'var(--ink)';
      const s = p.getPointAtLength(0); box.querySelector('svg').insertAdjacentHTML('beforeend', `<text class="num" x="${s.x - 6}" y="${s.y - 2}">${i + 1}</text>`);
    }
  };
  /** 描写：每画一笔，比较起点/终点/方向和标准笔画；对了把标准笔画描成墨色，错了提示 */
  J.tracer = function (box, paths, onDone) {
    box.innerHTML = J.strokeSvg(paths) + '<canvas></canvas>';
    const svg = box.querySelector('svg'), ink = [...svg.querySelectorAll('.ink path')], cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    ink.forEach(p => p.style.opacity = 0);
    let k = 0, pts = [], miss = 0;
    const size = () => { const r = box.getBoundingClientRect(); cv.width = r.width * devicePixelRatio; cv.height = r.height * devicePixelRatio; };
    size();
    const toV = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109]; };
    const hintNext = () => { svg.querySelectorAll('.hintdot').forEach(x => x.remove()); if (k < ink.length) { const s = ink[k].getPointAtLength(0); svg.insertAdjacentHTML('beforeend', `<circle class="hintdot" cx="${s.x}" cy="${s.y}" r="4" fill="var(--shu)" opacity=".7"/>`); } };
    hintNext();
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts = [toV(e)]; };
    cv.onpointermove = e => {
      if (!pts.length) return; const q = toV(e); pts.push(q);
      const r = cv.width / 109; ctx.lineWidth = 4.2 * r; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(45,91,136,.75)';
      const a = pts[pts.length - 2]; ctx.beginPath(); ctx.moveTo(a[0] * r, a[1] * r); ctx.lineTo(q[0] * r, q[1] * r); ctx.stroke();
    };
    cv.onpointerup = () => {
      if (pts.length < 2 || k >= ink.length) { pts = []; return; }
      const p = ink[k], L = p.getTotalLength(), s = p.getPointAtLength(0), t = p.getPointAtLength(L);
      const a = pts[0], b = pts[pts.length - 1], d = (u, v) => Math.hypot(u[0] - v.x, u[1] - v.y);
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const ok = d(a, s) < 20 && d(b, t) < 24 && len > L * 0.45 && len < L * 2.2;
      ctx.clearRect(0, 0, cv.width, cv.height); pts = [];
      if (ok) { p.style.opacity = 1; p.style.stroke = 'var(--ink)'; k++; miss = 0; hintNext(); if (k === ink.length && onDone) onDone(true); }
      else { miss++; J.toast(miss >= 2 ? '看红点：从红点开始，按动画的方向写' : '这一笔的起点或方向不太对，再试一次'); if (miss >= 2) J.animateOne(p); }
    };
    return { reset() { k = 0; ink.forEach(p => p.style.opacity = 0); ctx.clearRect(0, 0, cv.width, cv.height); hintNext(); } };
  };
  J.animateOne = function (p) { const L = p.getTotalLength(); p.style.opacity = 1; p.style.stroke = 'var(--shu)'; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.style.transition = 'none'; void p.getBoundingClientRect(); p.style.transition = 'stroke-dashoffset .8s'; p.style.strokeDashoffset = 0; setTimeout(() => { p.style.opacity = 0; p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; }, 1300); };

  /* ---------- 假名详情 ---------- */
  J.kanaSheet = function (ch) {
    const d = K()[ch] || {}, hira = JA.toHira(ch), isK = ch !== hira, ro = romaOf(ch);
    const first = [...ch][0], d1 = K()[first] || {};
    const w = d.w, sayW = w ? (w[1] && !isK ? w[1] : w[0]) : '';
    const yoon = ch.length > 1;
    const html = `<div class="stack" style="text-align:center">
      <div class="row" style="justify-content:center;gap:18px"><span class="q-big" lang="ja" style="margin:0">${ch}</span>
        <div style="text-align:left"><div style="font-size:24px;font-weight:700">${ro}</div><div class="row">${J.playBtn(ch, 'N')}<button class="icon-btn play" data-say="${ch}" data-v="K" title="男声">🔉</button></div></div></div>
      ${yoon ? `<div class="tip ai" style="text-align:left">拗音：<b lang="ja">${first}</b> + 小写 <b lang="ja">${ch.slice(1)}</b> 合成<b>一拍</b>，读得像一个音 <b>${ro}</b>，不要读成两拍的 <span lang="ja">${first}${String.fromCharCode(ch.charCodeAt(1) + 1)}</span>。</div>` : ''}
      ${d.o ? `<div class="card flat"><div class="small muted" style="margin-bottom:8px">字源：${isK ? '取汉字的一部分' : '汉字的草书'}</div>
        <div class="origin"><div class="morph" id="morph"><span class="a" lang="ja">${d.o}</span><span class="b" lang="ja">${ch}</span></div></div>
        <p class="small" style="margin:8px 0 0">${isK ? '片' : '平'}假名「<b lang="ja">${ch}</b>」来自汉字「<b lang="ja">${d.o}</b>」。${d.n ? esc(d.n) : ''}</p><button class="btn ghost sm" id="morph-go">▶ 再看一次变化</button></div>` : ''}
      ${d1.st && !yoon ? `<div class="row" style="justify-content:center;align-items:flex-start;gap:20px">
        <div><div class="small muted">笔顺（${d.st.length} 画）</div><div class="stroke-box" id="anim"></div><button class="btn ghost sm" id="anim-go" style="margin-top:8px">▶ 播放笔顺</button></div>
        <div><div class="small muted">描一描</div><div class="stroke-box" id="trace"></div><button class="btn ghost sm" id="trace-re" style="margin-top:8px">↺ 重写</button></div></div>` : ''}
      ${w ? `<div class="card flat row" style="justify-content:center;gap:16px"><span style="font-size:46px">${d.e || ''}</span><div style="text-align:left"><div lang="ja" style="font-size:26px">${esc(w[0])}${w[1] && w[1] !== w[0] ? `<span class="muted" style="font-size:16px">（${esc(w[1])}）</span>` : ''}</div><div class="muted">${esc(w[2])}</div></div>${J.playBtn(sayW, 'N')}</div>` : ''}
      <div class="row" style="justify-content:center"><button class="btn matcha" id="k-got">✓ 我记住了</button><button class="btn ghost" id="k-again">还不熟</button></div></div>`;
    const sh = J.sheet(html);
    const m = sh.querySelector('#morph'); const go = () => { if (!m) return; m.classList.remove('go'); setTimeout(() => m.classList.add('go'), 80); };
    if (m) { setTimeout(go, 500); sh.querySelector('#morph-go').onclick = go; }
    const an = sh.querySelector('#anim');
    if (an) { J.animateStrokes(an, d.st); sh.querySelector('#anim-go').onclick = () => J.animateStrokes(an, d.st); const tr = J.tracer(sh.querySelector('#trace'), d.st, () => { J.toast('写对了！🎉'); J.fsrs.grade(kid(ch), 'w', 3); }); sh.querySelector('#trace-re').onclick = () => tr.reset(); }
    setTimeout(() => J.say(ch), 300);
    sh.querySelector('#k-got').onclick = () => { J.fsrs.grade(kid(ch), 'r', 3); J.log({ m: 'kana', id: kid(ch), d: 'r', ok: true, self: 1 }); J.closeSheet(); J.render(); };
    sh.querySelector('#k-again').onclick = () => { J.fsrs.grade(kid(ch), 'r', 1); J.closeSheet(); J.render(); };
  };
  J.kanaUtil = { chars, kid, romaOf, SETS };
})();
