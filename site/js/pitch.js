/* 录音与音高曲线：麦克风录音（MediaRecorder + 原始采样），算基频（与 tools/f0.py 相同的算法），和原声曲线画在一起比 */
(function () {
  'use strict';
  const J = window.J;
  const SR = 16000, HOP = 320, WIN = 640;
  /** Float32Array（任意采样率）→ 16k */
  function resample(x, sr) { if (sr === SR) return x; const r = sr / SR, n = Math.floor(x.length / r), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = x[Math.floor(i * r)]; return o; }
  J.f0 = function (x, sr) {
    x = resample(x, sr);
    const lo = SR / 400 | 0, hi = SR / 70 | 0, out = [];
    let rmsAll = 0; for (let i = 0; i < x.length; i++) rmsAll += x[i] * x[i]; rmsAll = Math.sqrt(rmsAll / Math.max(1, x.length)) + 1e-9;
    const f = new Float32Array(WIN);
    for (let i = 0; i + WIN < x.length; i += HOP) {
      let m = 0; for (let j = 0; j < WIN; j++) m += x[i + j]; m /= WIN;
      let e = 0; for (let j = 0; j < WIN; j++) { f[j] = x[i + j] - m; e += f[j] * f[j]; }
      if (Math.sqrt(e / WIN) < rmsAll * 0.25) { out.push(null); continue; }
      let best = -1, bk = 0; const ac = k => { let s = 0; for (let j = 0; j + k < WIN; j++) s += f[j] * f[j + k]; return s / e; };
      for (let k = lo; k < hi; k++) { const v = ac(k); if (v > best) { best = v; bk = k; } }
      if (best < 0.45) { out.push(null); continue; }
      const a = ac(bk - 1), b = best, c = ac(bk + 1), k = bk + 0.5 * (a - c) / (a - 2 * b + c + 1e-9);
      const kk = isFinite(k) && Math.abs(k - bk) < 1 ? k : bk; out.push(SR / kk);
    }
    const v = out.filter(Boolean).sort((a, b) => a - b); if (!v.length) return [];
    const med = v[v.length >> 1];
    let st = out.map(o => o == null ? null : 12 * Math.log2(o / med));
    st = st.map((s, i) => { if (s == null) return null; const w = st.slice(Math.max(0, i - 1), i + 2).filter(z => z != null).sort((a, b) => a - b); return w[w.length >> 1]; }).map(s => s != null && Math.abs(s) > 9 ? null : s);
    while (st.length && st[0] == null) st.shift(); while (st.length && st[st.length - 1] == null) st.pop();
    return st.map(s => s == null ? null : Math.round(s * 2));
  };
  /** 画曲线：ref 原声（蓝），me 我的录音（橙）；都按各自长度拉伸到同一宽度，纵轴为半音 */
  J.drawF0 = function (cv, ref, me) {
    const r = cv.getBoundingClientRect(), W = cv.width = r.width * devicePixelRatio, H = cv.height = r.height * devicePixelRatio, ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = '#eee6d8'; ctx.lineWidth = 1; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, H * i / 4); ctx.lineTo(W, H * i / 4); ctx.stroke(); }
    const line = (arr, col, wd) => { if (!arr || !arr.length) return; ctx.strokeStyle = col; ctx.lineWidth = wd * devicePixelRatio; ctx.lineJoin = ctx.lineCap = 'round'; let pen = false; ctx.beginPath();
      arr.forEach((v, i) => { const x = 12 + (W - 24) * i / Math.max(1, arr.length - 1); if (v == null) { pen = false; return; } const y = H / 2 - v / 2 * (H / 26); pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; }); ctx.stroke(); };
    line(ref, '#2d5b88', 3.2); line(me, '#e9a62c', 2.6);
  };
  /** 打分：两条曲线按时间拉伸对齐后比较走向（相关系数），给出「高低走势」相似度 */
  J.f0Score = function (ref, me) {
    if (!ref || !me || ref.length < 4 || me.length < 4) return null;
    const N = 40, s = (a) => { const o = []; for (let i = 0; i < N; i++) { const v = a[Math.round(i * (a.length - 1) / (N - 1))]; o.push(v); } return o; };
    const a = s(ref), b = s(me), P = [];
    for (let i = 0; i < N; i++) if (a[i] != null && b[i] != null) P.push([a[i], b[i]]);
    if (P.length < 8) return null;
    const ma = P.reduce((x, p) => x + p[0], 0) / P.length, mb = P.reduce((x, p) => x + p[1], 0) / P.length;
    let sab = 0, saa = 0, sbb = 0; for (const [x, y] of P) { sab += (x - ma) * (y - mb); saa += (x - ma) ** 2; sbb += (y - mb) ** 2; }
    const r = sab / Math.sqrt(saa * sbb + 1e-9);
    return Math.max(0, Math.round((r + 1) / 2 * 100));
  };
  /** 录音：返回 { stop() → Promise<{blob, url, f0}> } */
  J.record = async function () {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('这个浏览器不支持录音');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), src = ac.createMediaStreamSource(stream);
    const proc = ac.createScriptProcessor(4096, 1, 1), chunks = [];
    proc.onaudioprocess = e => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    src.connect(proc); proc.connect(ac.destination);
    const mr = window.MediaRecorder ? new MediaRecorder(stream) : null, parts = [];
    if (mr) { mr.ondataavailable = e => parts.push(e.data); mr.start(); }
    return {
      stop: () => new Promise(ok => {
        const finish = () => {
          proc.disconnect(); src.disconnect(); stream.getTracks().forEach(t => t.stop());
          const n = chunks.reduce((s, c) => s + c.length, 0), x = new Float32Array(n); let o = 0; for (const c of chunks) { x.set(c, o); o += c.length; }
          const blob = parts.length ? new Blob(parts, { type: parts[0].type || 'audio/webm' }) : null;
          const f0 = J.f0(x, ac.sampleRate); ac.close();
          ok({ blob, url: blob ? URL.createObjectURL(blob) : null, f0, sec: n / ac.sampleRate });
        };
        if (mr && mr.state !== 'inactive') { mr.onstop = finish; mr.stop(); } else finish();
      }),
    };
  };
  /** 录音按钮小部件：点一下开始，再点一下停止；回调拿到结果 */
  J.recButton = function (btn, onDone) {
    let rec = null;
    btn.onclick = async () => {
      if (!rec) {
        try { J.stopAudio(); rec = await J.record(); btn.classList.add('rec'); btn.dataset.lbl = btn.textContent; btn.textContent = '■ 停止'; }
        catch (e) { J.toast('不能录音：' + (e.message || '请允许使用麦克风')); rec = null; }
      } else { const r = rec; rec = null; btn.classList.remove('rec'); btn.textContent = btn.dataset.lbl || '🎙 录音'; onDone(await r.stop()); }
    };
  };
})();
