/* 邮局 · 写作：三句话小作文模板、大作文模板与范文（找错版）、三扣作文万能模板；原稿纸练写，自动检查字数和文体，AI 按高考评分标准点评 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, ruby = s => JA.ruby(s || '', esc);
  const need = () => J.opt('data/writing.js');
  J.route('/write', async () => {
    await need();
    const W = J.WRITING || {};
    return `<div class="ph"><div><div class="eyebrow">邮局 · さくぶん</div><h1>写作：先套模板，再写出自己的话</h1>
      <p class="lead">高考写作 30 分：一般是 300～350 字、です・ます体。练法：① 背熟一类题的模板 ② 在原稿纸上限时写 ③ 自查字数和文体 ④ 请 AI 老师按评分标准点评（它只指出问题，不替你重写）。</p></div><a class="btn shu lg" href="#/write/pad">✍️ 打开原稿纸</a></div>
      <div class="grid g3">
        <a class="card hover mod c-shu" href="#/write/xzw"><div class="art">✉️</div><div><h3>三句话小作文</h3><p>通知、邀请、道歉、感谢、申请……${W.xzw ? W.xzw.length + ' 页模板' : ''}（《三句话小作文模板》）</p></div></a>
        <a class="card hover mod c-ai" href="#/write/dzw"><div class="art">📜</div><div><h3>大作文模板</h3><p>成长、收获、印象深刻的事……附「找错」练习（《大作文》）</p></div></a>
        <a class="card hover mod c-yamabuki" href="#/write/zw3"><div class="art">🗂️</div><div><h3>三扣作文</h3><p>历年真题分析、评分标准、六大类万能模板、应用文（《日语作文专项》）</p></div></a>
      </div>
      <div class="sec-title"><h2>高考作文评分要点</h2></div>
      <div class="grid g3">${[['内容', '紧扣题目要点，每个要点都写到'], ['结构', '开头点题、中间展开（理由/事例）、结尾总结'], ['语言', '用词准确、语法正确，句型有变化'], ['文体', '全文统一用です・ます体（或统一用简体），不能混用'], ['格式', '原稿纸：段首空一格，标点占一格'], ['字数', '题目要求的字数范围内（通常 300～350 字）']].map(([a, b]) => `<div class="card"><b>${a}</b><p class="small muted" style="margin:4px 0 0">${b}</p></div>`).join('')}</div>`;
  }, { crumb: [['写作']], tab: 'learn' });

  function pages(key, title, src) {
    return async () => {
      await need();
      const P = (J.WRITING || {})[key];
      J.crumb([['写作', '#/write'], [title]]);
      if (!P) return `<div class="empty"><span class="big">✉️</span>正在整理这份资料。先看 <a href="books/${src}/index.html">原资料</a>。</div>`;
      return `<div class="ph"><div><div class="eyebrow">${esc(title)}</div><h1>${esc(title)}</h1><p class="lead">原资料逐页整理。日文句子可以点着听；觉得好的句子点「收藏」，写作时在原稿纸旁边能看到。</p></div><div class="row"><a class="btn ghost" href="books/${src}/index.html">原资料</a><a class="btn shu" href="#/write/pad">去写</a></div></div>
        ${P.map(pg => `<div class="card" style="margin-bottom:12px"><div class="small muted">第 ${pg.p} 页</div>${pg.fix ? fixBlock(pg) : ''}${pg.b.map(b => b.t === 'h' ? `<h3>${esc(b.x)}</h3>` : `<div class="${/[\u3040-\u30ff]/.test(b.x) ? 'qline' : 'zhline'}" ${/[\u3040-\u30ff]/.test(b.x) ? 'lang="ja"' : ''}>${ruby(b.x).replace(/\n/g, '<br>')}${/[\u3040-\u30ff]/.test(b.x) ? ` <button class="chip fav" data-x="${esc(JA.plain(b.x))}">☆ 收藏</button>` : ''}</div>`).join('')}</div>`).join('')}`;
    };
  }
  /** 「找错」：原资料里的范文有语法错误，先让学生自己找，再看订正（订正由 AI 起草、人工核对） */
  function fixBlock(b) {
    return `<div class="tip shu" style="margin:8px 0">✍️ <b>找错练习</b>：这一页范文里有 ${b.fix.length} 处语法错误（原资料如此）。先读一遍自己找，再点开核对。<details style="margin-top:8px"><summary class="small" style="cursor:pointer;color:var(--shu)">🔍 看答案</summary>${b.fix.map(f => `<div class="small" style="margin:6px 0"><s lang="ja">${esc(f[0])}</s> → <b lang="ja">${esc(f[1])}</b>　<span class="muted">${esc(f[2])}</span></div>`).join('')}<div class="tiny muted">订正由 AI 起草、对照语法书核对，供参考。</div></details></div>`;
  }
  J.route('/write/xzw', pages('xzw', '三句话小作文模板', 'gk-xzw'), { crumb: [['写作', '#/write']], tab: 'learn' });
  J.route('/write/dzw', pages('dzw', '高考大作文模板', 'gk-dzw'), { crumb: [['写作', '#/write']], tab: 'learn' });
  J.route('/write/zw3', pages('zw3', '三扣作文 · 日语作文专项', 'gk-zw3'), { crumb: [['写作', '#/write']], tab: 'learn' });
  document.addEventListener('click', e => { const f = e.target.closest('.fav'); if (!f) return; J.store.up('favs', [], a => (a.includes(f.dataset.x) || a.push(f.dataset.x), a.slice(-100))); f.textContent = '★ 已收藏'; });

  /* ---------- 原稿纸 ---------- */
  const COLS = 20;
  function grid(text) {
    const cells = [];
    for (const line of text.split('\n')) {
      const chars = [...line];
      if (!chars.length) { for (let i = 0; i < COLS; i++) cells.push(''); continue; }
      for (let i = 0; i < chars.length; i++) cells.push(chars[i]);
      const r = cells.length % COLS; if (r) for (let i = r; i < COLS; i++) cells.push('');
    }
    while (cells.length < COLS * 18) cells.push('');
    return `<div class="genko">${cells.map((c, i) => `<i class="${/[、。，．「」』『]/.test(c) ? 'p' : ''}${(i + 1) % (COLS * 5) === 0 ? ' n' : ''}">${esc(c)}</i>`).join('')}</div>`;
  }
  function check(text) {
    const body = text.replace(/\s/g, ''), n = [...body].length;
    const sents = text.split(/[。！？\n]/).map(s => s.trim()).filter(s => s.length > 3);
    const polite = sents.filter(s => /(です|ます|ました|ません|でした|ましょう|ませんか|ください|でしょう)[かね]?$/.test(s)).length;
    const plain = sents.filter(s => /(だ|である|た|ない|る|う|い)$/.test(s) && !/(です|ます|ました|ません|でした|ましょう|ください)$/.test(s)).length;
    const paraOk = text.split('\n').filter(l => l.trim()).every(l => /^[\u3000]/.test(l) || /^.{0,12}$/.test(l));
    const long = sents.filter(s => s.length > 70).length;
    const out = [];
    out.push([n >= 300 && n <= 350 ? 'ok' : n ? 'no' : '', `字数：${n} 字（目标 300～350）`]);
    out.push([!(polite && plain) ? 'ok' : 'no', polite && plain ? `文体混用：「です・ます」结尾 ${polite} 句，简体结尾 ${plain} 句。全文要统一。` : `文体统一（${polite ? 'です・ます体' : plain ? '简体' : '—'}）`]);
    out.push([paraOk ? 'ok' : 'no', paraOk ? '段落开头空一格' : '每段开头要空一格（全角空格）']);
    out.push([long ? 'no' : 'ok', long ? `${long} 个句子超过 70 字，读起来吃力，可以拆开` : '句子长度合适']);
    return out;
  }
  J.route('/write/pad', async () => {
    await need();
    const topics = ((J.WRITING || {}).topics || []);
    const draft = J.store.get('draft', { t: '', x: '' }), favs = J.store.get('favs', []);
    setTimeout(() => {
      const ta = J.$('#w-ta'), out = J.$('#w-grid'), ck = J.$('#w-check'), tsel = J.$('#w-topic');
      const upd = () => { out.innerHTML = grid(ta.value); ck.innerHTML = check(ta.value).map(([s, t]) => `<div class="cando ${s === 'ok' ? 'on' : ''}"><span class="ck">${s === 'ok' ? '✓' : s === 'no' ? '!' : ''}</span><div>${esc(t)}</div></div>`).join(''); J.store.set('draft', { t: tsel.value, x: ta.value }); };
      JA.bindIme(ta); ta.addEventListener('input', upd); tsel.onchange = () => { J.$('#w-req').textContent = (topics.find(x => x.t === tsel.value) || {}).r || ''; upd(); }; upd(); tsel.onchange();
      J.$('#w-indent').onclick = () => { ta.setRangeText('\u3000', ta.selectionStart, ta.selectionEnd, 'end'); ta.focus(); upd(); };
      J.$('#w-ai').onclick = () => {
        if (!ta.value.trim()) return J.toast('先写一点再请老师看');
        J.store.up('write', {}, o => (o.n = (o.n || 0) + 1, o));
        J.aiAsk(`请按高考日语作文评分标准（内容、结构、语言、文体、格式、字数，满分30分）点评我的作文。题目：${tsel.value || '自拟'}。${J.$('#w-req').textContent}\n要求：①给出每一项的简短评价和总分估计；②按「助词、变形、用词、文体、同形异义词、表达不自然」分类列出具体错误，写出原句和改法；③不要替我把全文重写。\n我的作文：\n${ta.value}`, { mode: 'teacher' });
      };
      J.$('#w-time').onclick = e => { const b = e.target; if (b._t) { clearInterval(b._t); b._t = 0; b.textContent = '⏱ 计时 25 分钟'; return; } let s = 25 * 60; b._t = setInterval(() => { s--; b.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s <= 0) { clearInterval(b._t); b._t = 0; J.toast('时间到！检查一下字数和文体'); } }, 1000); J.onLeave(() => clearInterval(b._t)); };
    }, 0);
    return `<div class="ph"><div><div class="eyebrow">原稿纸 · げんこうようし</div><h1>限时写作</h1><p class="lead">左边打字（罗马字自动变假名，也可以用自己的日语输入法），右边按原稿纸格式排好。写完先看自查，再请 AI 老师点评。</p></div></div>
      <div class="grid g2"><div class="card stack"><div class="row"><select class="input" id="w-topic" style="flex:1;min-height:40px"><option value="">自拟题目</option>${topics.map(t => `<option ${t.t === draft.t ? 'selected' : ''}>${esc(t.t)}</option>`).join('')}</select><button class="btn ghost sm" id="w-time">⏱ 计时 25 分钟</button></div>
        <div class="small muted" id="w-req" style="white-space:pre-wrap"></div>
        <textarea class="input ja" id="w-ta" rows="14" lang="ja" placeholder="例：\u3000私の一番の思い出は……" style="font-size:18px;line-height:1.8">${esc(draft.x)}</textarea>
        <div class="row"><button class="btn ghost sm" id="w-indent">插入段首空格</button><span class="sp"></span><button class="btn shu" id="w-ai">🤖 请 AI 老师点评</button></div>
        <div id="w-check"></div>${favs.length ? `<details><summary class="small">我收藏的句子（${favs.length}）</summary>${favs.map(f => `<div class="small" lang="ja" style="padding:4px 0;border-bottom:1px dashed var(--line)">${esc(f)}</div>`).join('')}</details>` : ''}</div>
        <div class="card"><div id="w-grid"></div></div></div>
      <style>.genko{display:grid;grid-template-columns:repeat(${COLS},1fr);border-top:1px solid #e3b7ae;border-left:1px solid #e3b7ae;font-family:var(--font-ja)}.genko i{font-style:normal;aspect-ratio:1;border-right:1px solid #e3b7ae;border-bottom:1px solid #e3b7ae;display:grid;place-items:center;font-size:clamp(10px,1.4vw,17px)}.genko i.p{place-items:start start;padding:2px}.genko i.n{box-shadow:inset 0 -2px 0 #d9503b}</style>`;
  }, { crumb: [['写作', '#/write'], ['原稿纸']], tab: 'learn' });
})();
