/* 我的：学习复盘（自己看）+ 家长简报（只给汇总）+ 学习数据导出/导入/清空（覆盖全部 ja- 开头的存储） */
(function () {
  'use strict';
  const J = window.J, esc = J.esc, DAY = 864e5;
  function stats() {
    const log = J.store.get('log', []), now = Date.now(), wk = log.filter(r => now - r.t < 7 * DAY), days = J.store.get('days', {});
    const acc = a => a.length ? Math.round(a.filter(r => r.ok).length / a.length * 100) : null;
    // 一周后还记得：同一个知识点，第一次学过 6 天以后的作答正确率（只看「隔了一周再考」的，当天正确率不算）
    const first = {}; for (const r of log) if (r.id && !(r.id in first)) first[r.id] = r.t;
    const later = log.filter(r => r.id && r.t - first[r.id] >= 6 * DAY);
    const cats = {}; for (const r of log) if (!r.ok && r.c && now - r.t < 30 * DAY) cats[r.c] = (cats[r.c] || 0) + 1;
    const srs = J.store.get('srs', {}), dims = { r: [0, 0, 0, 0], l: [0, 0, 0, 0], p: [0, 0, 0, 0], w: [0, 0, 0, 0] };
    for (const [k, c] of Object.entries(srs)) { if (!k.startsWith('w:')) continue; const d = k.split('|')[1]; if (!dims[d]) continue; dims[d][c.s >= 21 ? 3 : c.s >= 3 ? 2 : 1]++; }
    const words = new Set(Object.keys(srs).filter(k => k.startsWith('w:')).map(k => k.split('|')[0])).size;
    const newWeek = new Set(wk.filter(r => r.id && first[r.id] >= now - 7 * DAY && r.id.startsWith('w:')).map(r => r.id)).size;
    const mins = Math.round(wk.reduce((s, r) => s + Math.min(r.ms || 8000, 60000), 0) / 60000);
    return { log, wk, acc7: acc(wk), later: acc(later), laterN: later.length, cats, dims, words, newWeek, mins, nDays: Object.keys(days).length, days };
  }
  J.route('/me', () => {
    const s = stats(), plan = J.store.get('plan', { min: 25, focus: '课本同步', days: 5 }), notes = J.store.get('notes', []);
    const cats = Object.entries(s.cats).sort((a, b) => b[1] - a[1]).slice(0, 6), mx = cats.length ? cats[0][1] : 1;
    const D = { r: '认得', l: '听得懂', p: '说/拼得出', w: '写得对' };
    return `<div class="ph"><div><div class="eyebrow">我的 · ふりかえり</div><h1>学习复盘</h1><p class="lead">这一页是给你自己看的：看清楚进步在哪、坑在哪，再定下周的计划。</p></div></div>
      <div class="grid g4">
        <div class="card"><div class="small muted">学过的天数</div><div style="font-size:32px;font-weight:700">${s.nDays}</div><div class="small muted">本周约 ${s.mins} 分钟</div></div>
        <div class="card"><div class="small muted">本周正确率</div><div style="font-size:32px;font-weight:700">${s.acc7 == null ? '—' : s.acc7 + '%'}</div><div class="small muted">七到八成最合适：太高说明太简单</div></div>
        <div class="card"><div class="small muted">一周后还记得</div><div style="font-size:32px;font-weight:700;color:var(--matcha)">${s.later == null ? '—' : s.later + '%'}</div><div class="small muted">${s.laterN ? `基于 ${s.laterN} 次隔周作答` : '学满一周后出现'}——这才是真本事</div></div>
        <div class="card"><div class="small muted">单词</div><div style="font-size:32px;font-weight:700">${s.words}</div><div class="small muted">本周新学 ${s.newWeek} 个</div></div>
      </div>
      <div class="grid g2" style="margin-top:16px">
        <div class="card"><h3>单词的四项本领</h3><p class="small muted" style="margin-top:0">认得不等于会写。四项分开记，哪项弱就练哪项。</p>${Object.entries(s.dims).map(([d, a]) => { const t = a[1] + a[2] + a[3]; return `<div style="margin:10px 0"><div class="row between small"><b>${D[d]}</b><span class="muted">学过 ${t} · 记得 ${a[2]} · 牢固 ${a[3]}</span></div><div class="bar"><i style="width:${J.pct(a[2] + a[3], Math.max(t, 1))}%"></i></div></div>`; }).join('')}</div>
        <div class="card"><h3>最近 30 天的坑</h3>${cats.length ? cats.map(([c, n]) => `<div style="margin:10px 0"><div class="row between small"><b>${J.errLabel(c)}</b><span>${n} 次 ${J.ERR[c] && J.ERR[c][2] ? `<a href="${J.ERR[c][2]}">去练 →</a>` : ''}</span></div><div class="bar shu"><i style="width:${J.pct(n, mx)}%"></i></div><div class="tiny muted">${J.ERR[c] ? esc(J.ERR[c][1]) : ''}</div></div>`).join('') : '<p class="muted">还没有错题记录。</p>'}</div>
      </div>
      <div class="grid g2" style="margin-top:16px">
        <div class="card stack"><h3>下周计划（自己定）</h3>
          <label class="small">每天 <input class="input" id="pl-min" type="number" min="10" max="120" value="${plan.min}" style="width:80px;display:inline-block;min-height:36px"> 分钟，每周 <input class="input" id="pl-days" type="number" min="1" max="7" value="${plan.days}" style="width:70px;display:inline-block;min-height:36px"> 天</label>
          <label class="small">重点：<select class="input" id="pl-focus" style="min-height:40px">${['课本同步', '单词量', '听力和发音', '语法和变形', '高考备考', '写作'].map(f => `<option ${f === plan.focus ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
          <button class="btn" id="pl-save">保存计划</button><p class="tiny muted" style="margin:0">连续学习每周允许断一天，不会清零。</p></div>
        <div class="card stack"><h3>一分钟复盘</h3><textarea class="input" id="note" rows="3" placeholder="今天学会了什么？哪里还模糊？明天先做什么？"></textarea><div class="row"><span class="small">我觉得今天学会了：</span>${[1, 2, 3, 4, 5].map(n => `<button class="chip self" data-n="${n}">${'★'.repeat(n)}</button>`).join('')}</div><button class="btn ghost" id="note-save">记下来</button>
          <div class="small" style="max-height:160px;overflow:auto">${notes.slice(-8).reverse().map(n => `<div style="padding:6px 0;border-bottom:1px dashed var(--line)"><span class="muted">${new Date(n.t).toLocaleDateString()} ${'★'.repeat(n.self || 0)}</span> ${esc(n.x)}</div>`).join('')}</div></div>
      </div>
      <div class="sec-title"><h2>给家长的简报</h2><span class="small muted">只有汇总，不含具体作答</span></div>
      <div class="card"><p id="brief" style="margin:0">本周学习约 ${s.mins} 分钟，学了 ${Object.keys(s.days).filter(d => +d >= J.day(Date.now() - 6 * DAY)).length} 天；本周正确率 ${s.acc7 == null ? '—' : s.acc7 + '%'}，一周后还记得 ${s.later == null ? '—（满一周后统计）' : s.later + '%'}；累计单词 ${s.words} 个，本周新学 ${s.newWeek} 个。${cats.length ? `最近要多练：${cats.slice(0, 2).map(([c]) => J.errLabel(c)).join('、')}。` : ''}</p><button class="btn ghost sm" id="copy" style="margin-top:10px">复制简报</button></div>
      <div class="sec-title"><h2>学习数据</h2><span class="small muted">只存在这台电脑的浏览器里（${J.store.keys().length} 项）</span></div>
      <div class="card row"><button class="btn" id="exp">💾 导出备份</button><label class="btn ghost">📂 导入备份<input type="file" id="imp" accept=".json" hidden></label><button class="btn ghost" id="clr" style="color:var(--bad)">清空全部记录</button><a class="btn ghost" href="#/about">关于本站</a></div>`;
  }, { crumb: [['我的']], tab: 'me' });
  let selfN = 0;
  document.addEventListener('click', e => {
    const id = e.target.id, sf = e.target.closest('.self');
    if (sf) { selfN = +sf.dataset.n; J.$$('.self').forEach(b => b.classList.toggle('on', +b.dataset.n <= selfN)); }
    if (id === 'pl-save') { J.store.set('plan', { min: +J.$('#pl-min').value, days: +J.$('#pl-days').value, focus: J.$('#pl-focus').value }); J.toast('计划已保存'); }
    if (id === 'note-save') { const x = J.$('#note').value.trim(); if (!x) return J.toast('写一句就好'); J.store.up('notes', [], a => (a.push({ t: Date.now(), x, self: selfN }), a.slice(-200))); J.render(); }
    if (id === 'copy') { navigator.clipboard && navigator.clipboard.writeText(J.$('#brief').textContent).then(() => J.toast('已复制')); }
    if (id === 'exp') { const blob = new Blob([JSON.stringify(J.store.dump())], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `言の葉町-学习记录-${J.day()}.json`; a.click(); J.toast('已导出'); }
    if (id === 'clr') { if (confirm('确定清空全部学习记录吗？建议先导出备份。这一步不能撤销。')) { const n = J.store.clear(); J.toast(`已清空 ${n} 项`); J.render(); } }
  });
  document.addEventListener('change', e => {
    if (e.target.id !== 'imp' || !e.target.files[0]) return;
    const r = new FileReader(); r.onload = () => { try { const n = J.store.load(JSON.parse(r.result)); J.toast(`已导入 ${n} 项`); J.render(); } catch (err) { J.toast('导入失败：' + err.message); } }; r.readAsText(e.target.files[0]);
  });
})();
