/* 共用界面：注音开关、词条显示、通用练习器（先回想再看答案、即时具体反馈、FSRS 评分、错误归类）。 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  /* ---------- 注音假名：显示 / 悬停才显示 / 隐藏（拐杖要逐步撤掉） ---------- */
  const FURI = ['on', 'hover', 'off'], FURI_LBL = { on: '注音：显示', hover: '注音：悬停显示', off: '注音：隐藏' };
  J.applyFuri = function () {
    const m = J.setting('furi', 'on');
    document.body.classList.toggle('furi-off', m === 'off');
    document.body.classList.toggle('furi-hover', m === 'hover');
    const b = J.$('#furi-btn'); if (b) { b.title = FURI_LBL[m] + '（点击切换）'; b.classList.toggle('dim', m !== 'on'); b.querySelector('.ico').textContent = m === 'off' ? 'ア' : 'あ'; }
  };
  J.cycleFuri = function () { const m = J.setting('furi', 'on'); const n = FURI[(FURI.indexOf(m) + 1) % 3]; J.set('furi', n); J.applyFuri(); J.toast(FURI_LBL[n]); };

  /* ---------- 中国学生常见错误类型（每次答错都归一类，用于诊断和推送练习） ---------- */
  J.ERR = {
    voicing: ['清浊不分', '普通话分送气/不送气，不分清浊：か/が、た/だ、ぱ/ば 要靠声带振动区分。', '#/sound/voicing'],
    long: ['长音漏掉', '长音多占一拍：おばさん（阿姨）≠ おばあさん（奶奶）。', '#/sound/long'],
    sokuon: ['促音漏掉', '促音っ 是停顿一拍：きて（来）≠ きって（邮票）。', '#/sound/sokuon'],
    hatsuon: ['拨音不到位', 'ん 自己占一拍，不能吞掉。', '#/sound/mora'],
    yoon: ['拗音读错', 'きゃ 是一拍，不是 き+や 两拍：きやく ≠ きゃく。', '#/sound/yoon'],
    pitch: ['声调不对', '日语是高低音调，同音词靠声调区分：はし（筷子）↘、はし（桥）↗。', '#/sound/pitch'],
    wa_ga: ['は/が 混用', 'は 提示话题，が 指出主语/新信息。', '#/grammar'],
    particle: ['助词用错', 'を（对象）、に（目的地/时间点/存在场所）、で（动作场所/手段）要分清。', '#/grammar'],
    conj: ['变形出错', '先判断动词类别，再按规则变。', '#/conj'],
    jita: ['自他动词混淆', 'ドアが開く（门开了）是自动词，ドアを開ける（开门）是他动词。', '#/grammar'],
    giving: ['授受方向错', 'あげる 给别人；くれる 别人给我（我这边）；もらう 我从别人那里得到。', '#/grammar'],
    keigo: ['敬语等级不当', '对老师、长辈、陌生人用礼貌体；尊他语和自谦语方向别弄反。', '#/grammar'],
    false_friend: ['同形异义词', '手紙 是信，不是手纸；勉強 是学习。', '#/kanji/ff'],
    kanji_read: ['汉字按中文读', '汉字有音读、训读，不能按普通话读。', '#/kanji'],
    kanji_form: ['字形写成中文', '日本字形和简体字不同：図≠图、歩≠步。', '#/kanji/forms'],
    meaning: ['词义没记住', '多在句子里用，比单背更牢。', ''],
    kana: ['假名认错', '形近假名：ぬ/め、ね/れ/わ、シ/ツ、ソ/ン。', '#/kana'],
  };
  J.errLabel = c => (J.ERR[c] || ['其他'])[0];

  /* ---------- 词条 ---------- */
  /** w: {ja 写法, kana 假名, acc 声调, zh 中文, pos 词性} */
  J.wordRuby = w => w.ja && w.ja !== w.kana && JA.hasKanji(w.ja) ? JA.ruby(JA.align(w.ja, w.kana), esc) : esc(w.ja || w.kana);
  J.wordHTML = function (w, o = {}) {
    const hasK = w.ja && w.ja !== w.kana && JA.hasKanji(w.ja);
    const pk = JA.pitchKana(w.kana, w.acc, esc);
    return hasK ? `<span class="word ${o.big ? 'big' : ''}" lang="ja"><span class="wj">${esc(w.ja)}</span><span class="wk">${pk}</span></span>`
      : `<span class="word ${o.big ? 'big' : ''}" lang="ja"><span class="wj">${pk}</span></span>`;
  };
  /** 掌握程度：0 没学 1 学过 2 记得 3 牢固（稳定度 ≥ 21 天） */
  J.level = function (id, dims = ['r']) {
    let best = 0;
    for (const d of dims) { const c = J.fsrs.card(id, d); if (!c) continue; const l = c.s >= 21 ? 3 : c.s >= 3 ? 2 : 1; best = Math.max(best, l); }
    return best;
  };
  J.LV = ['没学', '学过', '记得', '牢固'];
  J.dots = (lv) => `<span class="lvdots" title="${J.LV[lv]}">${[1, 2, 3].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
  J.pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  J.praise = () => J.pick(['答对了！', 'いいね！', 'その通り！', '完全正确', 'すごい！', '漂亮！']);
  J.encourage = () => J.pick(['差一点，再看一眼', '没关系，错了才记得牢', 'ドンマイ！', '记下这个坑，下次就不会了']);
})();

/* ---------- 通用练习器 ----------
   J.runQuiz(容器, { title, items, back, onDone, noRequeue })
   item: { id, dim, kind: 'choice'|'input', prompt, say, autoSay, options:[{html,val,ja}], answer, accept:[...], check(v), why, cat, catOf(v), hint, meta } */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  J.runQuiz = function (el, cfg) {
    const queue = cfg.items.slice(), total = queue.length, res = { ok: 0, no: 0, cats: {}, wrong: [], t0: Date.now() };
    const requeued = new Set();
    let idx = 0, item, t0, hinted, answered;
    function head() {
      const p = J.pct(idx, total + requeued.size);
      return `<div class="q-head"><a class="icon-btn" href="${cfg.back || '#/'}" title="退出">✕</a><div class="bar"><i style="width:${p}%"></i></div><span class="small muted">${Math.min(idx + 1, total + requeued.size)}/${total + requeued.size}</span></div>`;
    }
    function show() {
      if (!queue.length) return finish();
      item = queue.shift(); hinted = false; answered = false; t0 = Date.now();
      const opts = item.kind === 'choice' ? `<div class="opts">${item.options.map((o, i) => `<button class="opt ${o.ja ? 'ja' : ''}" ${o.ja ? 'lang="ja"' : ''} data-i="${i}"><span class="k">${i + 1}</span>${o.html}</button>`).join('')}</div>`
        : `<div class="q-input"><input class="input ja" id="q-in" placeholder="${esc(item.ph || '用罗马字输入，例如 neko → ねこ')}" lang="ja"><div class="row" style="justify-content:center;margin-top:12px"><button class="btn ghost sm" id="q-hint">💡 提示</button><button class="btn" id="q-ok">确定</button><button class="btn ghost sm" id="q-skip">不会</button></div></div>`;
      el.innerHTML = `<div class="quiz">${head()}<div class="q-card"><div class="q-prompt">${item.ask || ''}</div>${item.prompt || ''}${item.say ? `<div class="row" style="justify-content:center">${J.playBtn(item.say, item.v, 'lg-play')}${item.slow ? `<button class="icon-btn" data-say="${esc(item.say)}" data-rate="0.7" title="慢速">🐢</button>` : ''}</div>` : ''}${opts}<div id="q-fb"></div></div></div>`;
      if (item.say && item.autoSay !== false) setTimeout(() => { const b = el.querySelector('.lg-play'); if (b && !answered) J.say(item.say, { v: item.v, btn: b }); }, 250);
      if (item.kind === 'choice') el.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(item.options[+b.dataset.i].val, b));
      else {
        const inp = el.querySelector('#q-in'); JA.bindIme(inp, { onEnter: v => answer(v) }); setTimeout(() => inp.focus(), 50);
        el.querySelector('#q-ok').onclick = () => answer(JA.ime(inp.value, true));
        el.querySelector('#q-skip').onclick = () => answer(null);
        el.querySelector('#q-hint').onclick = () => { hinted = true; J.toast(item.hint || ('第一个字：' + esc(String(item.answer)[0] || ''))); };
      }
    }
    function isRight(v) {
      if (v == null) return false;
      if (item.check) return item.check(v);
      const acc = [item.answer].concat(item.accept || []);
      return acc.some(a => item.kind === 'input' ? JA.same(a, v) : a === v);
    }
    function answer(v, btn) {
      if (answered) return; answered = true;
      const ms = Date.now() - t0, ok = isRight(v);
      const cat = ok ? null : (item.catOf ? item.catOf(v) : item.cat) || 'meaning';
      if (item.kind === 'choice') el.querySelectorAll('.opt').forEach((b, i) => { const o = item.options[i]; b.disabled = true; if (o.val === item.answer || (item.check && item.check(o.val))) b.classList.add('right'); else if (b === btn) b.classList.add('wrong'); else b.classList.add('dim'); });
      else { const inp = el.querySelector('#q-in'); inp.disabled = true; inp.classList.add(ok ? 'right' : 'wrong'); }
      if (ok) res.ok++; else { res.no++; res.cats[cat] = (res.cats[cat] || 0) + 1; res.wrong.push(item); }
      if (item.id) J.fsrs.grade(item.id, item.dim || 'r', J.fsrs.auto(ok, ms, hinted, false), item.meta);
      J.log({ m: cfg.mod || 'quiz', id: item.id, d: item.dim, ok, ms, h: hinted ? 1 : 0, c: cat || undefined });
      if (!ok && !cfg.noRequeue && !requeued.has(item)) { requeued.add(item); queue.splice(Math.min(queue.length, 3), 0, item); }
      const why = item.why ? `<div class="why">${typeof item.why === 'function' ? item.why(v, ok) : item.why}</div>` : '';
      const catTip = !ok && J.ERR[cat] ? `<div class="why">📌 <b>${J.ERR[cat][0]}</b>：${J.ERR[cat][1]}</div>` : '';
      const ansShow = !ok && item.kind === 'input' ? `<div class="why">正确答案：<b lang="ja" class="ja">${esc(item.answerShow || item.answer)}</b></div>` : '';
      el.querySelector('#q-fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><span class="em">${ok ? '⭕' : '❌'}</span><div><b>${ok ? J.praise() : J.encourage()}</b>${ansShow}${why}${catTip}</div></div>
        <div class="conf">${ok ? '<button class="btn ghost sm" id="q-guess" title="其实是蒙的——会安排早点再复习">🎲 其实是猜的</button>' : ''}<button class="btn shu" id="q-next">继续 →</button></div>`;
      if (item.after) item.after(ok);
      const g = el.querySelector('#q-guess'); if (g) g.onclick = () => { if (item.id) J.fsrs.grade(item.id, item.dim || 'r', 2, item.meta); g.disabled = true; g.textContent = '好，早点再考你'; };
      const nx = el.querySelector('#q-next'); nx.onclick = () => { idx++; show(); }; nx.focus();
    }
    function finish() {
      const n = res.ok + res.no, p = J.pct(res.ok, n), sec = Math.round((Date.now() - res.t0) / 1000);
      const cats = Object.entries(res.cats).sort((a, b) => b[1] - a[1]);
      el.innerHTML = `<div class="quiz"><div class="q-card result"><div class="score">${p}%</div><p class="muted">第一次就答对的 ${total - new Set(res.wrong).size} / ${total} 题 · 用时 ${Math.floor(sec / 60)} 分 ${sec % 60} 秒</p>
        ${cats.length ? `<div class="tip shu" style="text-align:left"><b>这次的坑：</b>${cats.map(([c, k]) => `${J.errLabel(c)} ×${k}${J.ERR[c] && J.ERR[c][2] ? ` <a href="${J.ERR[c][2]}">去专项练 →</a>` : ''}`).join('；')}</div>` : '<div class="tip">全部拿下！这些内容会在快忘的时候再出现，帮你记得更久。</div>'}
        <div class="row" style="justify-content:center;margin-top:20px"><button class="btn ghost" id="q-again">再来一组</button><a class="btn" href="${cfg.back || '#/'}">完成</a></div></div></div>`;
      el.querySelector('#q-again').onclick = () => (cfg.again ? cfg.again() : J.runQuiz(el, cfg));
      if (cfg.onDone) cfg.onDone(res);
      J.emit('quiz-done', { mod: cfg.mod, ok: res.ok, n });
    }
    const keyh = e => {
      if (!el.isConnected) return removeEventListener('keydown', keyh);
      if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (!answered && item && item.kind === 'choice' && /^[1-9]$/.test(e.key)) { const b = el.querySelectorAll('.opt')[+e.key - 1]; if (b) b.click(); }
      else if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const nx = el.querySelector('#q-next'); if (nx) nx.click(); }
    };
    addEventListener('keydown', keyh); J.onLeave(() => removeEventListener('keydown', keyh));
    show();
  };
  /** 从候选里挑 n-1 个干扰项（去掉和答案相同的），返回打乱的选项 */
  J.makeOpts = function (answer, pool, n = 4, key = x => x) {
    const seen = new Set([key(answer)]), out = [answer];
    for (const x of J.shuffle(pool)) { const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } if (out.length >= n) break; }
    return J.shuffle(out);
  };
})();
