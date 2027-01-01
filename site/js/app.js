/* 启动：注音开关、复习角标、学习地图（#/learn）、关于（#/about），最后渲染当前路由 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  /** 全站模块目录（首页小镇、学习地图、AI 助教都从这里取） */
  J.MODS = [
    { id: 'kana', icon: 'あ', name: '五十音馆', ja: '五十音', href: '#/kana', c: 'shu', d: '平假名、片假名：字源动画、笔顺、描写、听音辨字', lv: '零基础起步' },
    { id: 'sound', icon: '🎧', name: '发音实验室', ja: '発音', href: '#/sound', c: 'ai', d: '拍、长音、促音、拗音、清浊、声调；录音和原声比音高', lv: '中国学生专项' },
    { id: 'words', icon: '🗂️', name: '单词屋', ja: '単語', href: '#/words', c: 'matcha', d: '按课本、按课学单词；认、听、拼、写四项分开记', lv: '各册词汇表' },
    { id: 'kanji', icon: '⛩️', name: '汉字神社', ja: '漢字', href: '#/kanji', c: 'yamabuki', d: '中日字形对照、同形异义词、从普通话推音读、日本笔顺', lv: '中国学生的长处' },
    { id: 'grammar', icon: '🧩', name: '语法工坊', ja: '文法', href: '#/grammar', c: 'fuji', d: '语法点：例句→找规律→练习→情景里用；助词、授受、自他', lv: '课本语法表' },
    { id: 'conj', icon: '⚙️', name: '变形机', ja: '活用', href: '#/conj', c: 'sakura', d: '动词、形容词变形：看着词尾变，程序出题无限练', lv: '高频动词' },
    { id: 'lessons', icon: '🚉', name: '课文车站', ja: '教科書', href: '#/books', c: 'ai', d: '课本同步：会话动画、点读、跟读、角色扮演、听写', lv: '初中·高中·标日' },
    { id: 'read', icon: '📖', name: '图书馆', ja: '読み物', href: '#/read', c: 'matcha', d: '只用学过的词写成的分级小故事', lv: '大量可懂输入' },
    { id: 'write', icon: '✉️', name: '邮局 · 写作', ja: '作文', href: '#/write', c: 'shu', d: '三句话小作文、高考大作文模板，原稿纸练写，AI 按评分标准点评', lv: '高考写作' },
    { id: 'exam', icon: '🎯', name: '高考备考', ja: '試験', href: '#/exam', c: 'yamabuki', d: '语法填空技巧、冲刺讲义、真题练习、计时模拟', lv: '高考日语' },
    { id: '3d', icon: '🧊', name: '3D 场景', ja: '3D', href: '#/3d', c: 'fuji', d: 'こそあど距离游戏、量词货架、神社参拜、在教室里问路', lv: 'Blender 建模' },
    { id: 'shelf', icon: '📚', name: '书架 · 课本复刻', ja: '本棚', href: '#/shelf', c: 'sakura', d: '全部 23 本资料的高清原书，可翻页、搜索、对照文字', lv: '原版资料' },
    { id: 'bj-advanced', icon: '🗺️', name: '标日中高级课程', ja: '中級・上級', href: '../课程/标日中高级/index.html', c: 'ai', d: '中级上/下、高级上/下 70 个现有五件套批次的统一导学页', lv: 'PDF 对应课件' },
  ];
  J.route('/learn', () => `
    <div class="ph"><div><div class="eyebrow">学习地图</div><h1>今天想去哪儿？ <span class="ja muted" lang="ja">どこへ行く？</span></h1>
    <p class="lead">按「先打基础 → 课本同步 → 输出运用 → 考试」排好了顺序。零基础从五十音开始；已经会假名的，可以去五十音馆做一次快测直接跳过。</p></div></div>
    <div class="grid g2">${J.MODS.map(m => `<a class="card hover mod c-${m.c}" href="${m.href}"><div class="art" ${m.icon.length === 1 ? 'lang="ja" style="font-family:var(--font-ja);font-weight:600"' : ''}>${m.icon}</div>
      <div><h3>${m.name}<span class="ja" lang="ja">${m.ja}</span></h3><p>${m.d}</p><div class="meta"><span class="chip">${m.lv}</span></div></div></a>`).join('')}</div>`,
  { crumb: [['学习地图']], tab: 'learn' });

  J.route('/about', () => `
    <div class="ph"><div><div class="eyebrow">关于</div><h1>关于言の葉町</h1></div></div>
    <div class="card stack">
      <p>这是给初高中学生用的日语学习网站，内容来自 <b>pdf/</b> 目录下的 23 份资料：人教版初中八、九年级和高中必修一、二，新版中日交流标准日本语初级到高级 6 册，以及高考单词、语法、作文专项资料。</p>
      <p><b>学习方法依据</b>：先回想再看答案（提取练习）、按遗忘规律复习（FSRS 算法）、不同内容混着练、图文声结合、一屏只讲一件事、答错给具体反馈并归类诊断。</p>
      <p><b>准确性</b>：日文以课本原文为准；扫描页由视觉大模型逐字转写，并与 OCR、词典（UniDic）交叉核对；动词变形由程序计算并用 UniDic 逐条校验；带「AI 参考」标记的中文译文和讲解是大模型起草的，可能有不准确的地方。</p>
      <p><b>开源资料与署名</b>：笔顺 KanjiVG（Ulrich Apel，CC BY-SA 3.0）；字体 Klee One（Fontworks，OFL）、Noto Sans JP（Google，OFL）；3D 引擎 three.js（MIT）；语音 Microsoft Edge 神经网络语音（七海、圭太）。标日单词、基本课文的文字版参考了 GitHub 上的整理（EatleNew/Japanese-learning、ytyt-yt/anki-biaori、Rabbit-Hu/vocab-helper），并与扫描原书核对。</p>
      <p class="muted small">课本内容版权归原出版社所有，本站只供家庭内部学习使用，请勿公开发布。</p>
    </div>`, { crumb: [['关于']] });

  function updateDue() { const n = J.fsrs.stats().due, b = J.$('#due-badge'); if (b) { b.textContent = n > 99 ? '99+' : n; b.classList.toggle('hide', !n); } }
  J.on('log', updateDue); J.on('page', updateDue);
  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState !== 'loading') init();
  let inited = false;
  function init() {
    if (inited) return; inited = true;
    J.applyFuri();
    const fb = J.$('#furi-btn'); if (fb) fb.onclick = J.cycleFuri;
    // 所有带 data-ime 的输入框自动接上罗马字输入法
    document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input[data-ime],textarea[data-ime]')) JA.bindIme(e.target); });
    J.store.up('days', {}, o => o); // 确保有记录
    J.render();
  }
})();
