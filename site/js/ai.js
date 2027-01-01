/* AI 助教：两个角色——「言叶老师」（中文讲解，先提示再讲）和「ハル」（日本同龄伙伴，只用简单日语聊天）。
   连本机服务 tools/server.py；没开服务时显示说明，离线功能照常可用。AI 说的内容可能有错，界面上写明。 */
(function () {
  'use strict';
  const J = window.J, esc = J.esc;
  const API = () => window.JP_API || 'http://127.0.0.1:8766', TOK = () => window.JP_TOKEN || '';
  const AI = J.ai = { online: false, mode: J.setting('aimode', 'teacher'), msgs: { teacher: [], buddy: [] } };
  const WHO = {
    teacher: { name: '言叶老师', ja: 'ことは先生', icon: '👩‍🏫', hello: '你好！我是言叶老师。哪里没看懂、哪道题不会，都可以问我。我会先给提示，你自己想出来记得最牢。' },
    buddy: { name: 'ハル', ja: 'ハル', icon: '🧑‍🎓', hello: 'はじめまして！ハルです。東京の高校一年生です。日本語でいっしょに話しましょう！好きなことは何ですか。' },
  };
  function context() {
    const crumb = J.$$('#crumb a, #crumb span:not(.sep)').map(x => x.textContent).join(' / ');
    const main = J.$('main'); const txt = main ? main.innerText.replace(/\s+/g, ' ').slice(0, 1200) : '';
    const log = J.store.get('log', []).slice(-200), cats = {}; for (const r of log) if (!r.ok && r.c) cats[r.c] = (cats[r.c] || 0) + 1;
    const weak = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, n]) => `${J.errLabel(c)}×${n}`).join('、');
    return `学生正在看：${crumb || '首页'}。页面内容摘要：${txt}\n学生最近的常见错误：${weak || '暂无'}。`;
  }
  const SYS = {
    teacher: () => `你是「言叶老师」，一位经验丰富、亲切的中国中学日语老师，学生是中国的初中生或高中生（课本：人教版初中/高中日语、新版标准日本语）。
原则：1) 学生问题目时，先给提示或反问，引导他自己想，学生说「直接告诉我」再给答案；2) 纠错时说清是哪类错：助词、变形、敬语、发音、同形异义词、文体；3) 用中文讲解，日文例句后面用括号标假名读音；4) 简短清楚（一般不超过 200 字），一次只讲一个要点；5) 内容必须准确，不确定就说不确定，建议查课本；6) 不替学生写作业或作文全文。\n${context()}`,
    buddy: () => `あなたは「ハル」、東京の高校一年生です。中国の中学生・高校生の友達と日本語で話します。
ルール：1) やさしい日本語で、必ずです・ます体（「〜の？」「〜だよ」などの普通体は使わない）、1〜3文で短く話す。中学・高校の教科書レベルの単語だけ使う。2) 最後に一つ質問をして会話を続ける。3) 相手の日本語に明らかな間違いがある時だけ、自然に返事をしてから最後に（ちょっと直すと：正しい文）と一つだけやさしく直す。間違いがなければ絶対に直さない。4) 相手が中国語で書いたら、日本語でどう言うかを一つ教えてから話を続ける。5) 中国語の説明はしない。\n（参考：${context().slice(0, 300)}）`,
  };
  async function ping() {
    if (!TOK()) { AI.online = false; return false; }
    try { const r = await fetch(API() + '/api/ping', { headers: { 'X-JP-Token': TOK() } }); AI.online = r.ok; } catch (e) { AI.online = false; }
    const f = J.$('#ai-fab'); if (f) f.classList.toggle('online', AI.online);
    return AI.online;
  }
  AI.tts = async (text, v) => { if (!AI.online) return null; const r = await fetch(API() + '/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-JP-Token': TOK() }, body: JSON.stringify({ text, v: v || 'N' }) }); return r.ok ? URL.createObjectURL(await r.blob()) : null; };
  AI.asr = async (blob, lang) => { const r = await fetch(API() + '/api/asr?lang=' + lang, { method: 'POST', headers: { 'X-JP-Token': TOK() }, body: blob }); const d = await r.json(); return d.text || ''; };
  async function stream(mode, onText) {
    const r = await fetch(API() + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-JP-Token': TOK() }, body: JSON.stringify({ system: SYS[mode](), messages: AI.msgs[mode], max_tokens: mode === 'teacher' ? 900 : 300, temperature: mode === 'teacher' ? 0.4 : 0.7 }) });
    if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', all = '';
    for (;;) { const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 2); if (!line.startsWith('data:')) continue; const ev = JSON.parse(line.slice(5)); if (ev.t === 'text') { all += ev.d; onText(all); } else if (ev.t === 'error') throw new Error(ev.msg); } }
    return all;
  }
  function panel() {
    let p = J.$('#ai-panel'); if (p) return p;
    p = document.createElement('div'); p.id = 'ai-panel'; p.className = 'hide';
    p.innerHTML = `<header><div class="who">${Object.entries(WHO).map(([k, w]) => `<button class="chip ai-who" data-m="${k}">${w.icon} ${w.name}</button>`).join('')}</div><span class="sp"></span><button class="icon-btn" id="ai-x" aria-label="关闭">✕</button></header>
      <div class="msgs" id="ai-msgs"></div><div class="chips" id="ai-chips"></div>
      <footer><button class="icon-btn rec-btn" id="ai-mic" title="说话">🎙</button><textarea class="input" id="ai-in" rows="1" placeholder="问问题，或者用日语聊天…" data-ime-off></textarea><button class="btn shu" id="ai-send">发送</button></footer>`;
    document.body.appendChild(p);
    p.querySelector('#ai-x').onclick = () => p.classList.add('hide');
    p.querySelectorAll('.ai-who').forEach(b => b.onclick = () => { AI.mode = b.dataset.m; J.set('aimode', AI.mode); draw(); });
    p.querySelector('#ai-send').onclick = () => send(p.querySelector('#ai-in').value);
    p.querySelector('#ai-in').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(e.target.value); } });
    const mic = p.querySelector('#ai-mic'); let rec = null;
    mic.onclick = async () => {
      if (!AI.online) return J.toast('语音识别需要先运行「启动AI助教.sh」');
      if (!rec) { try { rec = await J.need('js/pitch.js').then(() => J.record()); mic.classList.add('rec'); } catch (e) { J.toast('不能录音'); rec = null; } }
      else { const r = rec; rec = null; mic.classList.remove('rec'); const out = await r.stop(); if (out.blob) { const t = await AI.asr(out.blob, AI.mode === 'buddy' ? 'ja' : 'zh').catch(() => ''); if (t) p.querySelector('#ai-in').value = t; else J.toast('没听清'); } }
    };
    return p;
  }
  function draw() {
    const p = panel(), w = WHO[AI.mode], box = p.querySelector('#ai-msgs');
    p.querySelectorAll('.ai-who').forEach(b => b.classList.toggle('on', b.dataset.m === AI.mode));
    const msgs = AI.msgs[AI.mode];
    box.innerHTML = `<div class="m a" ${AI.mode === 'buddy' ? 'lang="ja"' : ''}>${esc(w.hello)}</div>` + msgs.map(m => `<div class="m ${m.role === 'user' ? 'u' : 'a'}" ${AI.mode === 'buddy' ? 'lang="ja"' : ''}>${esc(m.content)}${m.role === 'assistant' && AI.mode === 'buddy' ? ` <button class="icon-btn play" data-say="${esc(m.content.replace(/（ちょっと直すと.*$/s, ''))}" data-v="N2" style="width:28px;height:28px;font-size:12px">🔊</button>` : ''}</div>`).join('')
      + (AI.online ? '<div class="m sys">AI 生成的内容可能有错误，重要知识请以课本为准</div>' : `<div class="m sys">AI 助教还没连上：请在电脑上运行「启动AI助教.sh」（需要联网）。<br>不开也没关系，网站其他功能都能离线用。<br><button class="btn ghost sm" id="ai-retry" style="margin-top:6px">重新连接</button></div>`);
    const rt = box.querySelector('#ai-retry'); if (rt) rt.onclick = () => ping().then(draw);
    const chips = AI.mode === 'teacher' ? ['这一页的重点是什么？', '给我出 3 道小题', 'は和が到底怎么分？', '我最近总错的是什么？'] : ['こんにちは！', '趣味は何ですか。', '日本の学校について教えて', '中国の食べ物を紹介したい'];
    p.querySelector('#ai-chips').innerHTML = chips.map(c => `<button class="chip ai-chip" ${AI.mode === 'buddy' ? 'lang="ja"' : ''}>${esc(c)}</button>`).join('');
    p.querySelectorAll('.ai-chip').forEach(c => c.onclick = () => send(c.textContent));
    box.scrollTop = box.scrollHeight;
  }
  async function send(text) {
    text = String(text || '').trim(); if (!text) return;
    const p = panel(); p.querySelector('#ai-in').value = '';
    const mode = AI.mode, msgs = AI.msgs[mode];
    msgs.push({ role: 'user', content: text }); draw();
    if (!AI.online && !(await ping())) { msgs.push({ role: 'assistant', content: '（AI 助教没有连上。请先运行「启动AI助教.sh」，再点「重新连接」。）' }); draw(); return; }
    const box = p.querySelector('#ai-msgs'), el = document.createElement('div'); el.className = 'm a'; if (mode === 'buddy') el.lang = 'ja'; el.textContent = '…'; box.insertBefore(el, box.lastElementChild); box.scrollTop = box.scrollHeight;
    try { const all = await stream(mode, t => { el.textContent = t; box.scrollTop = box.scrollHeight; }); msgs.push({ role: 'assistant', content: all }); J.log({ m: 'ai', d: mode, ok: true }); draw(); if (mode === 'buddy' && J.setting('aispeak', true)) J.say(all.replace(/（ちょっと直すと.*$/s, ''), { v: 'N2' }); }
    catch (e) { msgs.pop(); el.textContent = '（' + (e.message || '出错了') + '）'; }
  }
  AI.open = function (mode) { if (mode) AI.mode = mode; const p = panel(); p.classList.remove('hide'); draw(); setTimeout(() => p.querySelector('#ai-in').focus(), 50); };
  J.aiAsk = function (text, opt = {}) { AI.open(opt.mode || 'teacher'); send(text); };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ai-ask]'); if (a) { e.preventDefault(); J.aiAsk(a.dataset.aiAsk, { mode: a.dataset.mode }); return; }
    const o = e.target.closest('[data-ai-open], a[href="#ai"]'); if (o) { e.preventDefault(); AI.open(o.dataset.mode || 'buddy'); }
  });
  function fab() { if (J.$('#ai-fab')) return; const b = document.createElement('button'); b.id = 'ai-fab'; b.title = 'AI 老师和 AI 伙伴'; b.innerHTML = '💬<span class="dot"></span>'; b.onclick = () => { const p = panel(); if (p.classList.contains('hide')) AI.open(); else p.classList.add('hide'); }; document.body.appendChild(b); }
  document.addEventListener('DOMContentLoaded', () => { fab(); ping(); });
  if (document.readyState !== 'loading') { fab(); ping(); }
})();
