/* FSRS-5 复习排程（参数取 open-spaced-repetition 的默认值），按「知识点 × 维度」各记一张卡。
   维度：r 认得（看日文想意思）、l 听得懂、p 说/拼得出（看中文写日文）、w 写得对（汉字写法）。
   评分：1 忘了、2 吃力、3 记得、4 很轻松。存储键 ja-srs：{ "w:c8:来客|r": {s,d,due,last,reps,lapses,st} } */
(function () {
  'use strict';
  const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  const DECAY = -0.5, FACTOR = 19 / 81, RET = 0.9, DAY = 864e5;
  const clampD = d => Math.min(10, Math.max(1, d));
  const R = (t, s) => Math.pow(1 + FACTOR * t / s, DECAY);
  const ivl = s => Math.max(1, Math.round(s / FACTOR * (Math.pow(RET, 1 / DECAY) - 1)));
  const S0 = g => W[g - 1];
  const D0 = g => clampD(W[4] - Math.exp(W[5] * (g - 1)) + 1);
  function nextD(d, g) {
    const delta = -W[6] * (g - 3);
    const d1 = d + delta * (10 - d) / 9;
    return clampD(W[7] * D0(4) + (1 - W[7]) * d1);
  }
  function sRecall(d, s, r, g) {
    const hard = g === 2 ? W[15] : 1, easy = g === 4 ? W[16] : 1;
    return s * (Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy + 1);
  }
  const sForget = (d, s, r) => Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
  const sShort = (s, g) => s * Math.exp(W[17] * (g - 3 + W[18]));

  /** 对一张卡评分，返回新卡（纯函数，便于测试） */
  function review(card, g, now = Date.now()) {
    const c = Object.assign({ reps: 0, lapses: 0 }, card || {});
    if (!c.st) { c.s = S0(g); c.d = D0(g); c.st = 1; }
    else {
      const days = (now - c.last) / DAY;
      if (days < 0.5) c.s = sShort(c.s, g);
      else { const r = R(days, c.s); c.s = g === 1 ? sForget(c.d, c.s, r) : sRecall(c.d, c.s, r, g); }
      c.d = nextD(c.d, g);
    }
    c.s = Math.max(0.1, c.s);
    if (g === 1) c.lapses++;
    c.reps++; c.last = now;
    // 忘了：10 分钟后再来；吃力且还很新：当天稍后再来；否则按稳定度排到若干天后（加一点随机，避免扎堆）
    if (g === 1) c.due = now + 10 * 60e3;
    else if (g === 2 && c.reps <= 2) c.due = now + 60 * 60e3;
    else { const n = ivl(c.s); c.due = now + (n + (n > 3 ? Math.round((Math.random() - .5) * n * .1) : 0)) * DAY; }
    return c;
  }
  const F = window.J.fsrs = { W, review, R, ivl };
  const S = window.J.store;
  F.key = (id, dim) => id + '|' + dim;
  F.card = (id, dim) => S.get('srs', {})[F.key(id, dim)];
  F.grade = function (id, dim, g, meta) {
    const all = S.get('srs', {}); const k = F.key(id, dim);
    all[k] = review(all[k], g); if (meta) all[k].m = meta; S.set('srs', all);
    return all[k];
  };
  /** 记忆保持率估计（0~1）：没学过返回 null */
  F.recall = function (id, dim, now = Date.now()) { const c = F.card(id, dim); return c && c.st ? R((now - c.last) / DAY, c.s) : null; };
  F.due = function (now = Date.now()) { const all = S.get('srs', {}); return Object.entries(all).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due); };
  F.stats = function () {
    const all = Object.values(S.get('srs', {}));
    const now = Date.now();
    return { cards: all.length, due: all.filter(c => c.due <= now).length, mature: all.filter(c => c.s >= 21).length, young: all.filter(c => c.s < 21).length };
  };
  /** 按作答结果自动评分：错→1；对但用了提示或很慢→2；对→3；对且很快且自评有把握→4 */
  F.auto = (ok, ms, hinted, sure) => !ok ? 1 : (hinted || ms > 12000) ? 2 : (sure && ms < 4000) ? 4 : 3;
})();
