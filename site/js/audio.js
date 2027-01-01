/* 声音：优先放提前合成好的 mp3（tools/tts.py 生成，按「声音|文字」的哈希命名），
   没有就请本机 AI 服务现合成，再不行用浏览器自带的日语语音。
   声音代号：N 七海（女）、K 圭太（男）、N2 少女（七海升调）、K2 少年（圭太升调） */
(function () {
  'use strict';
  const J = window.J;
  J.AUD = J.AUD || {};          // { 哈希: 时长ms }，由 data/audio-*.js 填充
  J.VOICES = { N: '七海（女声）', K: '圭太（男声）', N2: '少女声', K2: '少年声' };
  const BASE = 'media/audio/';
  let cur = null, curBtn = null, synthVoice = null;
  J.audioKey = (text, v) => J.hash(v + '|' + text);
  J.hasAudio = (text, v) => !!J.AUD[J.audioKey(text, v || 'N')];
  J.audioUrl = function (text, prefer) {
    const order = [prefer || J.setting('voice', 'N'), 'N', 'K', 'N2', 'K2'];
    for (const v of order) { const k = J.audioKey(text, v); if (J.AUD[k]) return BASE + k.slice(0, 2) + '/' + k + '.mp3'; }
    return null;
  };
  J.stopAudio = function () {
    if (cur) { try { cur.pause(); } catch (e) { /* 已停 */ } cur = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (curBtn) { curBtn.classList.remove('playing'); curBtn = null; }
  };
  function pickSynth() {
    if (synthVoice || !window.speechSynthesis) return synthVoice;
    const vs = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang));
    synthVoice = vs.find(v => /Google|Nanami|Kyoko|Otoya/i.test(v.name)) || vs[0] || null;
    return synthVoice;
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { synthVoice = null; pickSynth(); };
  /** 朗读。返回 Promise（读完时 resolve）。opt: { v 声音, rate 语速 0.5~1.2, btn 按钮（播放时高亮）, onTime(ms) } */
  J.say = function (text, opt = {}) {
    text = JA.plain(String(text || '')).trim();
    if (!text) return Promise.resolve();
    J.stopAudio();
    const rate = opt.rate || J.setting('rate', 1);
    if (opt.btn) { curBtn = opt.btn; curBtn.classList.add('playing'); }
    const done = ok => { if (curBtn === opt.btn && opt.btn) { opt.btn.classList.remove('playing'); curBtn = null; } ok(); };
    const url = J.audioUrl(text, opt.v);
    return new Promise(ok => {
      const playUrl = (u, revoke) => {
        const a = new Audio(u); cur = a; a.playbackRate = rate; a.preservesPitch = true;
        if (opt.onTime) a.ontimeupdate = () => opt.onTime(a.currentTime * 1000);
        a.onended = () => { if (revoke) URL.revokeObjectURL(u); done(ok); };
        a.onerror = () => { if (revoke) URL.revokeObjectURL(u); fallback(); };
        a.play().catch(() => fallback());
      };
      const fallback = () => {
        if (J.ai && J.ai.online && !opt._srv) {
          opt._srv = 1;
          J.ai.tts(text, opt.v).then(u => u ? playUrl(u, true) : synth()).catch(synth);
        } else synth();
      };
      const synth = () => {
        if (!window.speechSynthesis) return done(ok);
        const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; u.rate = rate * 0.95;
        const v = pickSynth(); if (v) u.voice = v;
        u.onend = () => done(ok); u.onerror = () => done(ok);
        speechSynthesis.speak(u);
      };
      if (url) playUrl(url); else fallback();
    });
  };
  /** 播放按钮：<button class="icon-btn play" data-say="文字" data-v="K">🔊</button> 全站点击即读 */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-say]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (b.classList.contains('playing')) { J.stopAudio(); return; }
    J.say(b.dataset.say, { v: b.dataset.v, btn: b, rate: b.dataset.rate ? +b.dataset.rate : undefined });
  });
  J.playBtn = (text, v, cls = '') => `<button class="icon-btn play ${cls}" data-say="${J.esc(JA.plain(text))}" ${v ? `data-v="${v}"` : ''} aria-label="朗读" title="朗读">🔊</button>`;
})();
