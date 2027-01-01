/* 3D 场景（模型由 Blender 建模，tools/blender/scenes.py）：こそあど距离游戏、量词货架、神社参拜。
   省电：只在有变化时渲染；切到别的页面、标签页隐藏、滚出屏幕都停止；离开页面释放显存。 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  const need3d = () => J.need('vendor/three/three.min.js').then(() => J.need('vendor/three/GLTFLoader.js', 'vendor/three/OrbitControls.js'));
  const cache = {};
  J.loadGLB = name => cache[name] || (cache[name] = J.need(`media/3d/${name}.js`).then(() => new Promise((ok, no) => {
    const raw = atob(J.GLB[name]), buf = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
    new THREE.GLTFLoader().parse(buf.buffer, '', ok, no);
  })));
  /** 建一个三维舞台：按需渲染，看不见就停 */
  J.stage = function (el, opt = {}) {
    const W = () => el.clientWidth, H = () => el.clientHeight;
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(W(), H()); r.outputEncoding = THREE.sRGBEncoding; r.shadowMap.enabled = true;
    el.prepend(r.domElement);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(opt.fov || 40, W() / H(), 0.1, 100);
    cam.position.set(...(opt.cam || [0, 6, 8]));
    scene.add(new THREE.HemisphereLight(0xfff6e8, 0xb9c7a8, 0.85));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9); sun.position.set(4, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); scene.add(sun);
    const ctl = new THREE.OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.target.set(...(opt.target || [0, 0.5, 0])); ctl.maxPolarAngle = Math.PI * 0.47; ctl.minDistance = 3; ctl.maxDistance = 16;
    let dirty = true, visible = true, alive = true, raf = 0; const anims = new Set();
    const S = { r, scene, cam, ctl, el, dirty: () => { dirty = true; kick(); }, anim: f => { anims.add(f); kick(); return () => anims.delete(f); } };
    function loop(t) { raf = 0; if (!alive || !visible || document.hidden) return; const moving = ctl.update(); anims.forEach(f => { if (f(t) === false) anims.delete(f); }); if (dirty || moving || anims.size) { r.render(scene, cam); dirty = false; } if (moving || anims.size) kick(); }
    function kick() { if (!raf && alive) raf = requestAnimationFrame(loop); }
    ctl.addEventListener('change', S.dirty);
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) S.dirty(); }); io.observe(el);
    const rs = () => { r.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); S.dirty(); }; addEventListener('resize', rs);
    const vis = () => { if (!document.hidden) S.dirty(); }; document.addEventListener('visibilitychange', vis);
    J.onLeave(() => { alive = false; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', rs); document.removeEventListener('visibilitychange', vis); ctl.dispose(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); r.dispose(); r.forceContextLoss && r.forceContextLoss(); });
    S.tween = (from, to, ms, f) => new Promise(ok => { const t0 = performance.now(); S.anim(t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; f(from.map((v, i) => v + (to[i] - v) * e)); if (k >= 1) { ok(); return false; } }); });
    S.ray = (ev, objs) => { const b = r.domElement.getBoundingClientRect(), m = new THREE.Vector2((ev.clientX - b.left) / b.width * 2 - 1, -(ev.clientY - b.top) / b.height * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(m, cam); return { hits: rc.intersectObjects(objs, true), rc }; };
    return S;
  };
  const shadows = g => g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  J.route('/3d', () => `<div class="ph"><div><div class="eyebrow">3D 场景 · さんじげん</div><h1>在三维场景里学</h1><p class="lead">有些知识和「空间」有关：说话人、听话人和东西之间的距离决定用 これ・それ・あれ；东西的形状决定量词；神社参拜的每一步发生在不同的地方。模型用 Blender 建模，可以用手指或鼠标转动视角。</p></div></div>
    <div class="grid g3">${[['kosoado', '📍', 'こそあど距离游戏', '把东西拖到不同位置，看该说 これ、それ 还是 あれ'], ['counters', '🍡', '量词货架', '铅笔一本、猫一匹、纸一枚：数一数，说对量词'], ['shrine', '⛩️', '神社参拜', '鸟居→手水舍→赛钱→摇铃→二礼二拍手一礼']].map(([id, ic, n, d]) => `<a class="card hover mod c-fuji" href="#/3d/${id}"><div class="art">${ic}</div><div><h3>${n}</h3><p>${d}</p></div></a>`).join('')}</div>`,
  { crumb: [['3D 场景']], tab: 'learn' });

  /* ---------- こそあど ---------- */
  const THINGS = { book: ['本', 'ほん', '书'], pen: ['ペン', 'ぺん', '笔'], bag: ['かばん', 'かばん', '书包'], clock: ['時計', 'とけい', '钟'], vase: ['花瓶', 'かびん', '花瓶'], umbrella: ['傘', 'かさ', '伞'], hat: ['帽子', 'ぼうし', '帽子'] };
  const R = 1.35;
  function which(p, me, you) { const dm = p.distanceTo(me), dy = p.distanceTo(you); return dm < R && dm <= dy ? 'こ' : dy < R ? 'そ' : 'あ'; }
  const WORD = { こ: ['これ', 'この', 'ここ'], そ: ['それ', 'その', 'そこ'], あ: ['あれ', 'あの', 'あそこ'] };
  J.route('/3d/kosoado', async (p, main) => {
    main.innerHTML = `<div class="ph"><div><div class="eyebrow">3D · こそあど</div><h1>これ・それ・あれ：看东西离谁近</h1><p class="lead">蓝衣服的是「我」（说话的人），红衣服的是「你」（听的人）。东西在我身边→<b>これ</b>；在你身边→<b>それ</b>；离我们俩都远→<b>あれ</b>。拖动地上的东西试试。</p></div><div class="seg" id="ks-mode"><button class="on" data-m="free">自由拖动</button><button data-m="quiz">考考我</button></div></div>
      <div class="scene3d" id="ks"><div class="hud"><span class="chip">🔵 我（話し手）</span><span class="chip shu">🔴 你（聞き手）</span><span class="chip" id="ks-q" style="display:none"></span></div><div class="say" id="ks-say" lang="ja">拖动一个东西开始吧</div></div>
      <div id="ks-opts" class="opts" style="display:none"></div>
      <div class="tip" style="margin-top:14px">后面接名词时用 この・その・あの（この本）；说地点用 ここ・そこ・あそこ；问「哪个」用 どれ・どの・どこ。</div>`;
    await need3d(); const g = await J.loadGLB('kosoado'), el = main.querySelector('#ks');
    const S = J.stage(el, { cam: [0, 6.5, 6.2], target: [0, 0.3, 0.3] }); const root = g.scene; shadows(root); S.scene.add(root);
    const me = root.getObjectByName('me'), you = root.getObjectByName('you'), items = Object.keys(THINGS).map(n => root.getObjectByName(n)).filter(Boolean);
    const spots = [[-1.2, -0.6], [-2.0, -0.8], [1.4, -0.4], [2.3, -0.5], [0.2, 2.2], [-2.6, 2.0], [2.8, 2.2], [0, 0.4]];
    items.forEach((o, i) => { const s = spots[i % spots.length]; o.position.set(s[0], o.position.y, s[1]); });
    // 两个人的「范围」圈
    const ring = (o, c) => { const m = new THREE.Mesh(new THREE.RingGeometry(R - 0.04, R, 64), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(o.position.x, 0.02, o.position.z); S.scene.add(m); };
    const mp = new THREE.Vector3(), yp = new THREE.Vector3(); me.getWorldPosition(mp); you.getWorldPosition(yp); mp.y = yp.y = 0; ring(me, 0x2d5b88); ring(you, 0xd9503b);
    S.dirty();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    let drag = null, mode = 'free', target = null;
    const say = (o) => { const p0 = o.position.clone(); p0.y = 0; const k = which(p0, mp, yp), [ja, , zh] = THINGS[o.name]; const s = `${WORD[k][0]}は${ja}です。`; main.querySelector('#ks-say').innerHTML = `<b>${WORD[k][0]}</b>は${esc(ja)}です。<span class="small muted" style="font-family:var(--font-ui)">（${k === 'こ' ? '在我身边' : k === 'そ' ? '在你身边' : '离我们都远'}：这是/那是${zh}）</span>`; J.say(s); return k; };
    el.addEventListener('pointerdown', ev => { if (mode !== 'free') return; const { hits } = S.ray(ev, items); if (hits.length) { let o = hits[0].object; while (o.parent && !THINGS[o.name]) o = o.parent; drag = o; S.ctl.enabled = false; el.setPointerCapture(ev.pointerId); } });
    el.addEventListener('pointermove', ev => { if (!drag) return; const { rc } = S.ray(ev, []); if (rc.ray.intersectPlane(plane, hit)) { drag.position.x = J.clamp(hit.x, -3.7, 3.7); drag.position.z = J.clamp(hit.z, -2.7, 2.7); S.dirty(); } });
    el.addEventListener('pointerup', () => { if (drag) { say(drag); J.log({ m: '3d', id: 'kosoado', ok: true }); } drag = null; S.ctl.enabled = true; });
    const opts = main.querySelector('#ks-opts');
    const quiz = () => {
      target = J.pick(items); const k = J.pick(['こ', 'そ', 'あ']); const base = k === 'こ' ? mp : k === 'そ' ? yp : null;
      let x, z; if (base) { const a = Math.random() * Math.PI * 2, d = 0.5 + Math.random() * 0.5; x = base.x + Math.cos(a) * d; z = base.z + Math.sin(a) * d; } else { [x, z] = J.pick([[0, 2.3], [-3.2, 2.2], [3.2, 2.0], [0.2, 0.9]]); }
      S.tween([target.position.x, target.position.z], [J.clamp(x, -3.6, 3.6), J.clamp(z, -2.6, 2.6)], 600, ([a, b]) => { target.position.x = a; target.position.z = b; S.dirty(); });
      const q = main.querySelector('#ks-q'); q.style.display = ''; q.textContent = `「我」指着${THINGS[target.name][2]}说……`;
      main.querySelector('#ks-say').innerHTML = `（　）は${THINGS[target.name][0]}です。`;
      opts.style.display = ''; opts.innerHTML = ['これ', 'それ', 'あれ'].map(w => `<button class="opt ja" lang="ja" data-w="${w}">${w}</button>`).join('');
      opts.querySelectorAll('.opt').forEach(b => b.onclick = () => { const p0 = target.position.clone(); p0.y = 0; const k2 = which(p0, mp, yp), ok = WORD[k2][0] === b.dataset.w; b.classList.add(ok ? 'right' : 'wrong'); J.log({ m: '3d', id: 'kosoado:q', ok, c: ok ? undefined : 'particle' }); J.fsrs.grade('ks:' + k2, 'r', ok ? 3 : 1); say(target); setTimeout(quiz, 1600); });
    };
    main.querySelector('#ks-mode').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; main.querySelectorAll('#ks-mode button').forEach(x => x.classList.toggle('on', x === b)); if (mode === 'quiz') quiz(); else { opts.style.display = 'none'; main.querySelector('#ks-q').style.display = 'none'; } };
  }, { crumb: [['3D 场景', '#/3d'], ['こそあど']], tab: 'learn' });

  /* ---------- 量词货架 ---------- */
  const CTR = { pencil: ['本', '鉛筆', 'えんぴつ', '铅笔'], paper: ['枚', '紙', 'かみ', '纸'], cat: ['匹', '猫', 'ねこ', '猫'], car: ['台', '車', 'くるま', '车'], book: ['冊', '本', 'ほん', '书'], apple: ['個', 'りんご', 'りんご', '苹果'], cup: ['杯', 'コーヒー', 'コーヒー', '咖啡'] };
  J.route('/3d/counters', async (p, main) => {
    main.innerHTML = `<div class="ph"><div><div class="eyebrow">3D · 量词</div><h1>数一数：几个？用什么量词？</h1><p class="lead">日语按东西的形状和种类选量词：细长的「本」、扁平的「枚」、小动物「匹」、机器「台」、书「冊」、小块的「個」、杯装的「杯」。1、3、6、8、10 常常会变音。</p></div></div>
      <div class="scene3d" id="ct"><div class="hud"><span class="chip" id="ct-q">准备中…</span></div><div class="say" id="ct-say" lang="ja"></div></div><div id="ct-opts" class="opts"></div>`;
    await need3d(); await J.need('js/numbers.js'); const g = await J.loadGLB('counters'), el = main.querySelector('#ct');
    const S = J.stage(el, { cam: [0, 1.5, 3.3], target: [0, 0.35, 0] }); shadows(g.scene);
    const shelf = g.scene.getObjectByName('shelf'); S.scene.add(shelf);
    const proto = {}; for (const k of Object.keys(CTR)) { const o = g.scene.getObjectByName(k); if (o) proto[k] = o; }
    let group = new THREE.Group(); S.scene.add(group);
    const round = () => {
      S.scene.remove(group); group = new THREE.Group(); S.scene.add(group);
      const k = J.pick(Object.keys(proto)), [c, ja, kana, zh] = CTR[k], n = J.pick([1, 2, 3, 4, 5, 6, 8, 10].filter(x => x <= (k === 'car' ? 4 : 10)));
      for (let i = 0; i < n; i++) { const o = proto[k].clone(); const row = i < 5 ? 0 : 1, col = i % 5; o.position.set(-1.4 + col * 0.7, row ? 0.63 : 0.06, (row ? -0.05 : 0.05)); o.rotation.y = (Math.random() - .5) * 0.5; group.add(o); }
      S.dirty();
      const right = NUM.counter(c, n), foils = J.uniq([right, ...Object.keys(NUM.COUNTERS).filter(x => x !== c && x !== 'つ').map(x => NUM.counter(x, n)), NUM.num(n) + right.slice(-2)]).filter(x => x).slice(0, 8);
      const opts = J.shuffle([right, ...J.sample(foils.filter(x => x !== right), 3)]);
      main.querySelector('#ct-q').textContent = `${zh}有几个？`;
      main.querySelector('#ct-say').innerHTML = `${esc(ja)}が（　）あります。`;
      const box = main.querySelector('#ct-opts'); box.innerHTML = opts.map(o => `<button class="opt ja" lang="ja" data-v="${o}">${o}</button>`).join('');
      box.querySelectorAll('.opt').forEach(b => b.onclick = () => { const ok = b.dataset.v === right; b.classList.add(ok ? 'right' : 'wrong'); if (!ok) box.querySelector(`[data-v="${right}"]`).classList.add('right');
        main.querySelector('#ct-say').innerHTML = `${esc(ja)}が<b>${n}${c}</b>（${right}）${k === 'cat' ? 'います' : 'あります'}。<div class="small muted" style="font-family:var(--font-ui)">「${c}」用于${esc(NUM.COUNTERS[c][0])}</div>`;
        J.say(`${ja}が${right}${k === 'cat' ? 'います' : 'あります'}。`); J.log({ m: '3d', id: 'ctr:' + c, ok, c: ok ? undefined : 'voicing' }); J.fsrs.grade('ctr:' + c, 'r', ok ? 3 : 1); setTimeout(round, 2600); });
    };
    round();
  }, { crumb: [['3D 场景', '#/3d'], ['量词']], tab: 'learn' });

  /* ---------- 神社参拜 ---------- */
  const STEPS = [
    ['torii', '鳥居の前で一礼', 'とりいのまえでいちれい', '在鸟居前鞠一躬再进去：鸟居是神域的入口。', [0, 1.6, 6.5], [0, 1.2, 2]],
    ['ground', '参道の端を歩く', 'さんどうのはしをあるく', '参道正中间是「神明走的路」，要靠边走。', [2.8, 3, 4], [0, 0, 0]],
    ['chozuya', '手水舎で手と口を清める', 'ちょうずやでてとくちをきよめる', '右手拿柄杓洗左手 → 换左手洗右手 → 再换右手，把水倒在左手心漱口 → 洗左手 → 竖起柄杓冲洗手柄。', [-0.6, 2.9, 2.4], [-2, 0.6, -0.6]],
    ['saisen', 'お賽銭を入れる', 'おさいせんをいれる', '走到拜殿前，轻轻把香油钱（お賽銭）投进赛钱箱。', [1.8, 2.0, -0.6], [0, 0.4, -3.4]],
    ['suzu', '鈴を鳴らす', 'すずをならす', '摇动铃绳，让铃发出声音。', [0.9, 1.8, -1.6], [0, 1.5, -3.7]],
    ['haiden', '二礼二拍手一礼', 'にれいにはくしゅいちれい', '深深鞠躬两次 → 拍手两次 → 双手合十许愿 → 最后再鞠躬一次。', [0, 2.6, -0.4], [0, 1.2, -4.7]],
  ];
  J.route('/3d/shrine', async (p, main) => {
    main.innerHTML = `<div class="ph"><div><div class="eyebrow">3D · 日本文化</div><h1>去神社参拜：一步一步来</h1><p class="lead">日本的神社是祭祀神道神明的地方。参拜有固定的礼节，教科书里讲日本文化时常提到。点「下一步」，镜头会带你走到每个地方。</p></div></div>
      <div class="scene3d" id="sh"><div class="hud"><span class="chip" id="sh-n">第 0 步</span></div><div class="say" id="sh-say"><span lang="ja">神社へようこそ！</span></div></div>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn ghost" id="sh-prev">← 上一步</button><button class="btn shu" id="sh-next">下一步 →</button><a class="btn ghost" href="#/3d/shrine/q">排一排顺序</a></div>
      <div class="tip" style="margin-top:14px">比一比：中国的寺庙一般是上香、合十许愿；日本神社是「二礼二拍手一礼」，而日本的寺院（お寺）合掌、<b>不拍手</b>。</div>`;
    await need3d(); const g = await J.loadGLB('shrine'), el = main.querySelector('#sh');
    // 模型从 Blender 导出时 Y 朝上：Blender (x, y, z) → three (x, z, -y)
    const S = J.stage(el, { cam: [6, 5, 9], target: [0, 0.8, -1.5] }); shadows(g.scene); S.scene.add(g.scene); S.dirty();
    let k = -1, glow = null;
    const go = async i => {
      k = J.clamp(i, 0, STEPS.length - 1); const [obj, ja, kana, zh, cp, tp] = STEPS[k];
      main.querySelector('#sh-n').textContent = `第 ${k + 1} / ${STEPS.length} 步`;
      main.querySelector('#sh-say').innerHTML = `<b lang="ja">${JA.ruby(`${ja}`, esc)}</b><div class="small muted" lang="ja">${kana}</div><div class="small" style="font-family:var(--font-ui);margin-top:4px">${esc(zh)}</div>`;
      J.say(ja);
      if (glow) glow(); const o = g.scene.getObjectByName(obj);
      if (o) { const mats = []; o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); mats.push(m.material); } }); const t0 = performance.now(); const stop = S.anim(t => { const v = (Math.sin((t - t0) / 260) + 1) / 2 * 0.35; mats.forEach(m => m.emissive && m.emissive.setRGB(v, v * 0.6, 0.1)); }); glow = () => { stop(); mats.forEach(m => m.emissive && m.emissive.setRGB(0, 0, 0)); S.dirty(); }; }
      const c0 = S.cam.position.toArray(), t0 = S.ctl.target.toArray();
      await S.tween(c0.concat(t0), cp.concat(tp), 1100, v => { S.cam.position.set(v[0], v[1], v[2]); S.ctl.target.set(v[3], v[4], v[5]); S.dirty(); });
      if (k === STEPS.length - 1) J.store.up('cando', {}, x => (x.shrine = 1, x));
    };
    main.querySelector('#sh-next').onclick = () => go(k + 1); main.querySelector('#sh-prev').onclick = () => go(k - 1);
  }, { crumb: [['3D 场景', '#/3d'], ['神社参拜']], tab: 'learn' });
  J.route('/3d/shrine/q', (p, main) => {
    const order = STEPS.map(s => s[1]); let picked = [];
    const draw = () => { const pool = J.shuffle(order.filter(o => !picked.includes(o)));
      main.innerHTML = `<div class="quiz"><div class="q-card"><div class="q-prompt">按参拜顺序点一遍</div><div class="stack" style="text-align:left">${picked.map((o, i) => `<div class="qline" lang="ja">${i + 1}. ${esc(o)}</div>`).join('')}</div>
        <div class="opts">${pool.map(o => `<button class="opt ja" lang="ja" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>${picked.length === order.length ? `<div class="fb ${picked.join() === order.join() ? 'ok' : 'no'}"><span class="em">${picked.join() === order.join() ? '⭕' : '❌'}</span><div><b>${picked.join() === order.join() ? '完全正确！' : '顺序不太对'}</b><div class="why" lang="ja">${order.map((o, i) => `${i + 1}. ${o}`).join('<br>')}</div></div></div><div class="conf"><a class="btn" href="#/3d/shrine">回到神社</a></div>` : ''}</div></div>`;
      main.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { picked.push(b.dataset.o); if (picked.length === order.length) J.log({ m: '3d', id: 'shrine:order', ok: picked.join() === order.join() }); draw(); }); };
    draw();
  }, { crumb: [['3D 场景', '#/3d'], ['参拜顺序']], tab: 'learn' });
})();
