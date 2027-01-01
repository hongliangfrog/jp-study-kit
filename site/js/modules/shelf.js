/* 书架：pdf/ 里的全部 23 份资料。每本：原书复刻（翻页、搜索、文字），以及在网站里对应的学习入口 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  const LINKS = {
    c8n: [['课文', '#/books/c8n'], ['单词', '#/words/c8n'], ['语法', '#/grammar?b=c8n']], c8: [['课文（新改版）', '#/books/c8n']],
    c9: [['课文', '#/books/c9'], ['单词', '#/words/c9'], ['语法', '#/grammar?b=c9']], c9v: [['单词', '#/words/c9'], ['语法', '#/grammar?b=c9']],
    g1: [['课文', '#/books/g1'], ['单词', '#/words/g1'], ['语法', '#/grammar?b=g1']], g2: [['课文', '#/books/g2'], ['单词', '#/words/g2'], ['语法', '#/grammar?b=g2']],
    bj1: [['课文', '#/books/bj1'], ['单词', '#/words/bj1']], bj2: [['课文', '#/books/bj2'], ['单词', '#/words/bj2']],
    // 中高级课文链路正在逐课终审；先把现有五件套批次和词汇入口统一收在课程导学页。
    bj3: [['课程导学', '../课程/标日中高级/index.html'], ['单词', '#/words/bj3']], bj4: [['课程导学', '../课程/标日中高级/index.html'], ['单词', '#/words/bj4']],
    bj5: [['课程导学', '../课程/标日中高级/index.html'], ['阅读', '#/read']], bj6: [['课程导学', '../课程/标日中高级/index.html'], ['阅读', '#/read']],
    dc1: [['单词', '#/words/dc1']], dc2: [['单词', '#/words/dc2'], ['变形', '#/conj']], jc1: [['发音', '#/sound'], ['语法', '#/grammar']], jc2: [['语法', '#/grammar'], ['变形', '#/conj']],
    'gk-jy': [['高考', '#/exam/jy']], 'gk-tk': [['语法填空', '#/exam/tk']], 'gk-zw3': [['作文', '#/write']], 'gk-dzw': [['大作文', '#/write/dzw']], 'gk-xzw': [['小作文', '#/write/xzw']],
    'gk-yf1': [['思维导图', '#/gk'], ['句型表', '#/gk/table'], ['真题', '#/exam/real']], 'gk-yf2': [['30 天讲解', '#/gk'], ['真题', '#/exam/real']],
  };
  J.route('/shelf', () => `<div class="ph"><div><div class="eyebrow">书架 · ほんだな</div><h1>全部资料：${J.BOOKS.length} 本</h1>
      <p class="lead">每一本都能翻看高清原书（能缩放、按页跳转、全书搜索）；有文字层的可以直接选中文字，扫描版在「文」里看这一页的逐字转写。右边的按钮是这本书在网站里对应的学习内容。</p></div></div>
    ${J.GROUPS.map(g => `<div class="shelf-group"><div class="sec-title"><h2>${g}</h2><span class="small muted">${J.BOOKS.filter(b => b.g === g).length} 本</span></div><div class="grid g2">
      ${J.BOOKS.filter(b => b.g === g).map(b => `<div class="card bookcard"><a class="cov" href="books/${b.id}/index.html"><img src="books/${b.id}/img/t001.webp" alt="${esc(b.t)}封面" loading="lazy"></a><div class="info">
        <h3>${esc(b.t)}</h3><div class="small muted">${b.pages} 页 · ${b.kind === 'text' ? '有文字层' : '扫描版'}${b.words ? ` · ${b.words} 个词` : ''}${b.lessons ? ` · ${b.lessons.length} 课` : ''}</div>${b.note ? `<div class="tiny muted">${esc(b.note)}</div>` : ''}
        <div class="acts"><a class="btn sm" href="books/${b.id}/index.html">📖 原书</a>${(LINKS[b.id] || []).map(([n, h]) => `<a class="btn ghost sm" href="${h}">${n}</a>`).join('')}</div></div></div>`).join('')}</div></div>`).join('')}`,
  { crumb: [['书架']], tab: 'shelf' });
})();
