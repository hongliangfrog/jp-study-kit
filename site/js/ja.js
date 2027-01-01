/* 日语引擎：假名表、罗马字输入、拍（モーラ）切分、声调线、注音解析、动词/形容词变形。全部纯函数，tools/tests 里用 Node 自检。 */
(function (root) {
  'use strict';
  const JA = {};
  // 五十音（行 × 段），null 表示空位
  JA.ROWS = [
    ['あ', 'a', ['あ', 'い', 'う', 'え', 'お'], ['a', 'i', 'u', 'e', 'o']],
    ['か', 'k', ['か', 'き', 'く', 'け', 'こ'], ['ka', 'ki', 'ku', 'ke', 'ko']],
    ['さ', 's', ['さ', 'し', 'す', 'せ', 'そ'], ['sa', 'shi', 'su', 'se', 'so']],
    ['た', 't', ['た', 'ち', 'つ', 'て', 'と'], ['ta', 'chi', 'tsu', 'te', 'to']],
    ['な', 'n', ['な', 'に', 'ぬ', 'ね', 'の'], ['na', 'ni', 'nu', 'ne', 'no']],
    ['は', 'h', ['は', 'ひ', 'ふ', 'へ', 'ほ'], ['ha', 'hi', 'fu', 'he', 'ho']],
    ['ま', 'm', ['ま', 'み', 'む', 'め', 'も'], ['ma', 'mi', 'mu', 'me', 'mo']],
    ['や', 'y', ['や', null, 'ゆ', null, 'よ'], ['ya', null, 'yu', null, 'yo']],
    ['ら', 'r', ['ら', 'り', 'る', 'れ', 'ろ'], ['ra', 'ri', 'ru', 're', 'ro']],
    ['わ', 'w', ['わ', null, null, null, 'を'], ['wa', null, null, null, 'o']],
    ['ん', 'n', ['ん', null, null, null, null], ['n', null, null, null, null]],
  ];
  JA.DAKU = [
    ['が', 'g', ['が', 'ぎ', 'ぐ', 'げ', 'ご'], ['ga', 'gi', 'gu', 'ge', 'go']],
    ['ざ', 'z', ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'], ['za', 'ji', 'zu', 'ze', 'zo']],
    ['だ', 'd', ['だ', 'ぢ', 'づ', 'で', 'ど'], ['da', 'ji', 'zu', 'de', 'do']],
    ['ば', 'b', ['ば', 'び', 'ぶ', 'べ', 'ぼ'], ['ba', 'bi', 'bu', 'be', 'bo']],
    ['ぱ', 'p', ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'], ['pa', 'pi', 'pu', 'pe', 'po']],
  ];
  JA.YOON = ['き', 'し', 'ち', 'に', 'ひ', 'み', 'り', 'ぎ', 'じ', 'び', 'ぴ'].map(k => {
    const base = { き: 'ky', し: 'sh', ち: 'ch', に: 'ny', ひ: 'hy', み: 'my', り: 'ry', ぎ: 'gy', じ: 'j', び: 'by', ぴ: 'py' }[k];
    return [k, ['ゃ', 'ゅ', 'ょ'].map(s => k + s), ['a', 'u', 'o'].map(v => base + v)];
  });
  const H0 = 0x3041, H1 = 0x3096, OFF = 0x60;
  JA.toKata = s => String(s).replace(/[\u3041-\u3096\u309d\u309e]/g, c => String.fromCharCode(c.charCodeAt(0) + OFF));
  JA.toHira = s => String(s).replace(/[\u30a1-\u30f6\u30fd\u30fe]/g, c => String.fromCharCode(c.charCodeAt(0) - OFF));
  JA.isKana = s => /^[\u3040-\u30ffー・\s]+$/.test(s);
  JA.hasKanji = s => /[\u3400-\u9fff\uf900-\ufaff々〆]/.test(s);
  JA.isHira = c => { const x = c.charCodeAt(0); return x >= H0 && x <= H1; };
  // 罗马字表（kana → romaji）
  const K2R = {};
  for (const T of [JA.ROWS, JA.DAKU]) for (const [, , ks, rs] of T) ks.forEach((k, i) => { if (k) K2R[k] = rs[i]; });
  for (const [, ks, rs] of JA.YOON) ks.forEach((k, i) => K2R[k] = rs[i]);
  Object.assign(K2R, { ぁ: 'xa', ぃ: 'xi', ぅ: 'xu', ぇ: 'xe', ぉ: 'xo', ゃ: 'xya', ゅ: 'xyu', ょ: 'xyo', ゎ: 'xwa', ゐ: 'wi', ゑ: 'we', ゔ: 'vu' });
  Object.assign(K2R, { ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du', うぃ: 'wi', うぇ: 'we', うぉ: 'wo', しぇ: 'she', じぇ: 'je', ちぇ: 'che', ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo', いぇ: 'ye' });
  JA.K2R = K2R;
  /** 假名 → 训令式/黑本式混合的罗马字（黑本式为主），长音符号按前一元音重复 */
  JA.romaji = function (s) {
    s = JA.toHira(s); let o = '';
    for (let i = 0; i < s.length; i++) {
      const two = s.substr(i, 2);
      if (K2R[two] && two.length === 2) { o += K2R[two]; i++; continue; }
      const c = s[i];
      if (c === 'っ') { const nx = JA.romaji(s.substr(i + 1, 2))[0] || 't'; o += nx === 'c' ? 't' : nx; continue; }
      if (c === 'ー') { o += o.slice(-1); continue; }
      if (c === 'ん') { o += /^[aiueoy]/.test(JA.romaji(s.substr(i + 1, 2))) ? "n'" : 'n'; continue; }
      o += K2R[c] != null ? K2R[c] : c;
    }
    return o;
  };

  /* ---------- 罗马字输入法（边打边变假名；大写或 kata=true 出片假名） ---------- */
  const R2K = {};
  for (const [k, r] of Object.entries(K2R)) if (!R2K[r]) R2K[r] = k;
  Object.assign(R2K, { si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ', wo: 'を', ji: 'じ', shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ',
    sya: 'しゃ', syu: 'しゅ', syo: 'しょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ', cya: 'ちゃ', cyu: 'ちゅ', cyo: 'ちょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
    jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ', dya: 'ぢゃ', dyu: 'ぢゅ', dyo: 'ぢょ',
    la: 'ぁ', li: 'ぃ', lu: 'ぅ', le: 'ぇ', lo: 'ぉ', lya: 'ゃ', lyu: 'ゅ', lyo: 'ょ', xtu: 'っ', ltu: 'っ', xtsu: 'っ', 'n\'': 'ん', nn: 'ん', '-': 'ー', ',': '、', '.': '。', '?': '？', '!': '！', '~': '〜', '[': '「', ']': '」' });
  JA.R2K = R2K;
  JA.ime = function (input, final = false) {
    let s = String(input), o = '';
    let i = 0;
    while (i < s.length) {
      const ch = s[i], lo = ch.toLowerCase(), up = ch !== lo;
      const conv = t => (up ? JA.toKata(t) : t);
      if (!/[a-z'\-,.?!~\[\]]/.test(lo)) { o += ch; i++; continue; }
      const nx = (s[i + 1] || '').toLowerCase();
      if (lo === nx && /[bcdfghjkmpqrstvwxyz]/.test(lo)) { o += conv('っ'); i++; continue; }
      if (lo === 'n' && nx && !/[aiueoyn']/.test(nx)) { o += conv('ん'); i++; continue; }
      if (lo === 'n' && nx === 'n' && /[aiueo]/.test((s[i + 2] || '').toLowerCase())) { o += conv('ん'); i++; continue; } // konnichiha → こんにちは
      let hit = false;
      for (let L = 4; L >= 1; L--) {
        const seg = s.substr(i, L).toLowerCase();
        if (seg.length === L && R2K[seg]) {
          if (seg === 'n' && !final) break; // 结尾的 n 先留着，等下一个字母
          o += conv(R2K[seg]); i += L; hit = true; break;
        }
      }
      if (!hit) { if (lo === 'n' && final) { o += conv('ん'); i++; } else { o += s.substr(i); break; } }
    }
    return o;
  };
  /** 把输入框接上罗马字输入法：<input data-ime> 也会自动接上 */
  JA.bindIme = function (el, opt = {}) {
    if (el._ime) return; el._ime = 1;
    el.setAttribute('autocomplete', 'off'); el.setAttribute('autocapitalize', 'off'); el.setAttribute('spellcheck', 'false'); el.lang = 'ja';
    el.addEventListener('input', e => {
      if (e.isComposing) return; // 用户自己开了日语输入法时不干预
      const v = el.value, pos = el.selectionStart;
      const head = JA.ime(v.slice(0, pos), false), tail = v.slice(pos);
      if (head + tail !== v) { el.value = head + tail; el.setSelectionRange(head.length, head.length); }
    });
    el.addEventListener('keydown', e => { if (e.key === 'Enter') { el.value = JA.ime(el.value, true); if (opt.onEnter) opt.onEnter(el.value); } });
  };

  /* ---------- 拍（モーラ）切分：小写ゃゅょぁぃぅぇぉゎ 跟前一个假名算一拍；っ ん ー 各算一拍 ---------- */
  const SMALL = /[ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ]/;
  JA.morae = function (kana) { const o = []; for (const c of String(kana)) { if (SMALL.test(c) && o.length) o[o.length - 1] += c; else if (/\S/.test(c)) o.push(c); } return o; };
  /** 声调型：n=0 平板，1 头高，n 中高/尾高。返回每拍高低（1/0）以及后续助词的高低 */
  JA.pitch = function (kana, n) {
    const m = JA.morae(kana), N = m.length; n = +n;
    const hl = m.map((_, i) => n === 0 ? (i === 0 ? 0 : 1) : n === 1 ? (i === 0 ? 1 : 0) : (i === 0 ? 0 : i < n ? 1 : 0));
    if (N === 1 && n === 0) hl[0] = 0;
    return { morae: m, hl, after: n === 0 ? 1 : 0, type: n === 0 ? '平板型' : n === 1 ? '头高型' : n === N ? '尾高型' : '中高型' };
  };
  /** 声调线 SVG：每拍一个点，高低用线连起来；空心点是后面接的助词 */
  JA.pitchSvg = function (kana, n, opt = {}) {
    if (n === '' || n == null || isNaN(+String(n).split(',')[0])) return '';
    const p = JA.pitch(kana, +String(n).split(',')[0]), w = opt.w || 26, hh = opt.h || 16, N = p.morae.length;
    const pts = p.hl.concat([p.after]).map((v, i) => [i * w + w / 2, v ? 4 : hh - 4]);
    const path = pts.map((q, i) => (i ? 'L' : 'M') + q[0] + ' ' + q[1]).join(' ');
    const dots = pts.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="3.4" class="${i === N ? 'pa' : 'pm'}"/>`).join('');
    return `<svg class="pitch" viewBox="0 0 ${(N + 1) * w} ${hh}" width="${(N + 1) * w}" height="${hh}" aria-label="声调${n}（${p.type}）"><path d="${path}"/>${dots}</svg>`;
  };

  /** 假名上画声调线（高拍上方画线，降调处画竖线）——和日本词典的标法一致 */
  JA.pitchKana = function (kana, acc, esc = x => x) {
    const n = parseInt(String(acc == null ? '' : acc).split(',')[0], 10);
    if (isNaN(n)) return `<span class="pk">${esc(kana)}</span>`;
    const p = JA.pitch(kana, n);
    return `<span class="pk" title="声调 ${n}（${p.type}）">` + p.morae.map((m, i) => {
      const hi = p.hl[i], next = i + 1 < p.morae.length ? p.hl[i + 1] : p.after, prev = i ? p.hl[i - 1] : 1;
      return `<span class="${hi ? 'h' : ''}${hi && !next ? ' d' : ''}${hi && !prev ? ' u' : ''}">${esc(m)}</span>`;
    }).join('') + (n === 0 ? '<span class="h tail"></span>' : '') + '</span>';
  };
  /* ---------- 注音：{漢字|かな} ---------- */
  const RUBY = /\{([^|{}]+)\|([^{}]+)\}/g;
  JA.ruby = (s, esc = x => x) => String(s).split(RUBY).map((x, i) => i % 3 === 0 ? esc(x) : i % 3 === 1 ? `<ruby>${esc(x)}<rt>` : `${esc(x)}</rt></ruby>`).join('');
  JA.plain = s => String(s).replace(RUBY, '$1');
  JA.reading = s => String(s).replace(RUBY, '$2');
  /** 词条 → 注音 HTML：汉字写法和假名都有时，按送假名对齐（食べる/たべる → {食|た}べる） */
  JA.align = function (kanji, kana) {
    if (!kanji || !JA.hasKanji(kanji)) return kanji || kana;
    const k = [...kanji], r = [...JA.toHira(kana)];
    let a = 0, b = 0;
    while (a < k.length && b < r.length && !JA.hasKanji(k[a]) && JA.toHira(k[a]) === r[b]) { a++; b++; }
    let c = k.length, d = r.length;
    while (c > a && d > b && !JA.hasKanji(k[c - 1]) && JA.toHira(k[c - 1]) === r[d - 1]) { c--; d--; }
    const mid = k.slice(a, c).join(''), rd = r.slice(b, d).join('');
    if (!rd) return kanji;
    return k.slice(0, a).join('') + `{${mid}|${rd}}` + k.slice(c).join('');
  };
  /** 答案比对：去掉空格标点、统一平假名、统一长音写法 */
  JA.norm = s => JA.toHira(JA.plain(String(s))).replace(/[\s、。，．,.!！?？「」『』（）()・〜~]/g, '').replace(/[ｰ−-]/g, 'ー');
  JA.same = (a, b) => JA.norm(a) === JA.norm(b);

  /* ---------- 变形引擎 ----------
     动词类别（与中国教材一致）：v1 一类（五段）、v2 二类（一段）、v3k 三类「来る」、v3s 三类「する／～する」
     每个结果同时给出写法和读音：{ s: '書いて', k: 'かいて' } */
  const COL = { う: 'わいうえお', く: 'かきくけこ', ぐ: 'がぎぐげご', す: 'さしすせそ', つ: 'たちつてと', ぬ: 'なにぬねの', ぶ: 'ばびぶべぼ', む: 'まみむめも', る: 'らりるれろ' };
  const TE = { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' };
  const HONOR = /(いらっしゃる|おっしゃる|なさる|くださる|ござる)$/;
  JA.FORMS = [
    ['masu', 'ます形', '書きます'], ['masen', '否定（礼貌）', '書きません'], ['mashita', '过去（礼貌）', '書きました'], ['masendeshita', '过去否定（礼貌）', '書きませんでした'],
    ['mashou', '劝诱（礼貌）', '書きましょう'], ['nai', 'ない形', '書かない'], ['nakatta', '过去否定（简体）', '書かなかった'], ['te', 'て形', '書いて'], ['ta', 'た形', '書いた'],
    ['tara', 'たら形', '書いたら'], ['ba', 'ば形（假定）', '書けば'], ['vol', '意志形', '書こう'], ['pot', '可能形', '書ける'], ['pass', '被动形', '書かれる'],
    ['caus', '使役形', '書かせる'], ['causpass', '使役被动形', '書かせられる'], ['imp', '命令形', '書け'], ['proh', '禁止形', '書くな'], ['tai', '愿望（たい）', '書きたい'], ['nagara', 'ながら', '書きながら'],
  ];
  function v1(stemS, stemK, end, form, dict) {
    const c = COL[end]; const a = c[0], i = c[1], e = c[3], o = c[4];
    const iku = end === 'く' && /(行く|いく|ゆく)$/.test(dict);
    const te = iku ? 'って' : (/(問う|請う|乞う)$/.test(dict) ? 'うて' : TE[end]);
    const ta = te.replace(/て$/, 'た').replace(/で$/, 'だ');
    const honor = HONOR.test(dict);
    const ii = honor ? 'い' : i;
    const aru = /^(ある|有る|在る)$/.test(dict);
    const neg = aru ? null : a;
    const m = {
      masu: ii + 'ます', masen: ii + 'ません', mashita: ii + 'ました', masendeshita: ii + 'ませんでした', mashou: ii + 'ましょう',
      nai: neg == null ? '' : neg + 'ない', nakatta: neg == null ? '' : neg + 'なかった', te, ta, tara: ta + 'ら', ba: e + 'ば', vol: o + 'う',
      pot: e + 'る', pass: a + 'れる', caus: a + 'せる', causpass: a + 'せられる', imp: honor ? 'い' : e, proh: end + 'な', tai: i + 'たい', nagara: i + 'ながら',
    };
    if (aru && /^(pot|pass|caus|causpass|imp|vol)$/.test(form)) return null; // ある没有这些形式（可能用 あり得る）
    if (honor && /^(pot|pass|caus|causpass|vol)$/.test(form)) return null;
    if (aru && (form === 'nai' || form === 'nakatta')) return { s: form === 'nai' ? 'ない' : 'なかった', k: form === 'nai' ? 'ない' : 'なかった' };
    return { s: stemS + m[form], k: stemK + m[form] };
  }
  const V2 = { masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', mashou: 'ましょう', nai: 'ない', nakatta: 'なかった', te: 'て', ta: 'た', tara: 'たら', ba: 'れば', vol: 'よう', pot: 'られる', pass: 'られる', caus: 'させる', causpass: 'させられる', imp: 'ろ', proh: 'るな', tai: 'たい', nagara: 'ながら' };
  const KURU = { masu: 'きます', masen: 'きません', mashita: 'きました', masendeshita: 'きませんでした', mashou: 'きましょう', nai: 'こない', nakatta: 'こなかった', te: 'きて', ta: 'きた', tara: 'きたら', ba: 'くれば', vol: 'こよう', pot: 'こられる', pass: 'こられる', caus: 'こさせる', causpass: 'こさせられる', imp: 'こい', proh: 'くるな', tai: 'きたい', nagara: 'きながら' };
  const SURU = { masu: 'します', masen: 'しません', mashita: 'しました', masendeshita: 'しませんでした', mashou: 'しましょう', nai: 'しない', nakatta: 'しなかった', te: 'して', ta: 'した', tara: 'したら', ba: 'すれば', vol: 'しよう', pot: 'できる', pass: 'される', caus: 'させる', causpass: 'させられる', imp: 'しろ', proh: 'するな', tai: 'したい', nagara: 'しながら' };
  /** 动词变形。v = { s: '書く', k: 'かく', c: 'v1' }（c 省略时按词尾猜，猜不准的一类「る」动词需要数据里写明） */
  JA.conj = function (v, form) {
    const s = v.s || v.k, k = v.k || v.s, c = v.c || JA.guessClass(s, k);
    if (c === 'v3k') {
      const stemS = s.replace(/(来る|くる)$/, ''), stemK = k.replace(/くる$/, '');
      const base = s.endsWith('来る') ? '来' : '';
      const end = KURU[form];
      return { s: stemS + (base ? base + end.slice(1) : end), k: stemK + end };
    }
    if (c === 'v3s') {
      const stemS = s.replace(/(する|ずる)$/, ''), stemK = k.replace(/(する|ずる)$/, '');
      if (form === 'pot' && /^[\u3400-\u9fff]$/.test(stemS)) return null; // 関する・愛する 这类一个汉字的サ变动词没有「～できる」
      return { s: stemS + SURU[form], k: stemK + SURU[form] };
    }
    if (c === 'v2') { const e = V2[form]; return { s: s.slice(0, -1) + e, k: k.slice(0, -1) + e }; }
    const end = k.slice(-1);
    if (!COL[end]) return null;
    return v1(s.slice(0, -1), k.slice(0, -1), end, form, s);
  };
  /** 按词尾猜类别：～する→三类；来る→三类；い段/え段+る→二类（例外表里的是一类）；其余一类 */
  // 只有假名、又一定是一类的「い段/え段+る」动词（かえる、きる、いる 这类有歧义的不放，靠数据写明类别）
  const V1_RU = new Set(['はいる', 'はしる', 'しる', 'かぎる', 'しゃべる', 'へる', 'すべる', 'ける', 'てる', 'にぎる', 'まいる', 'まじる', 'いじる', 'ねじる', 'ひねる', 'かじる', 'ちる', 'ののしる', 'よみがえる', 'つねる', 'ひるがえる', 'さえぎる', 'あざける', 'しげる']);
  const V1_RU_S = new Set(['帰る', '入る', '走る', '知る', '要る', '切る', '限る', '喋る', '減る', '滑る', '蹴る', '照る', '握る', '参る', '交じる', '混じる', '焦る', '散る', '湿る', '茂る', '遮る', '嘲る', '耽る', '覆る', '翻る', '捻る', '罵る', '甦る', '蘇る', '練る', '陥る', '侮る', '弄る', '詰る', '契る', '募る', '滾る', '火照る']);
  JA.guessClass = function (s, k) {
    k = k || s;
    if (/(する|ずる)$/.test(k) || s === 'する') return 'v3s';
    if ((/来る$/.test(s) && /くる$/.test(k)) || k === 'くる') return 'v3k';
    if (!/る$/.test(k)) return 'v1';
    if (V1_RU_S.has(s) || V1_RU.has(k)) return 'v1';
    const before = JA.toHira(k.slice(-2, -1));
    return /[いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ]/.test(before) ? 'v2' : 'v1';
  };
  /** 形容词变形。a = { s:'高い', k:'たかい', c:'a1'|'a2' } a1=一类（い形），a2=二类（な形） */
  JA.AFORMS = [['polite', '礼貌（です）'], ['neg', '否定'], ['past', '过去'], ['pastneg', '过去否定'], ['te', '中顿（て形）'], ['adv', '副词形'], ['noun', '名词化（さ）'], ['sou', '样态（そう）'], ['ba', '假定（ば／なら）'], ['mod', '修饰名词']];
  JA.aconj = function (a, form) {
    const s = a.s || a.k, k = a.k || a.s;
    if (a.c === 'a2') {
      const m = { polite: 'です', neg: 'ではない', past: 'だった', pastneg: 'ではなかった', te: 'で', adv: 'に', noun: 'さ', sou: 'そう', ba: 'なら', mod: 'な' };
      return { s: s + m[form], k: k + m[form] };
    }
    const ii = /(^|かっこ|格好|が|の)(いい|良い|よい)$/.test(s) && /(いい|よい)$/.test(k);
    const stS = ii ? s.replace(/(いい|良い|よい)$/, m => m === '良い' ? '良' : 'よ') : s.slice(0, -1);
    const stK = ii ? k.replace(/(いい|よい)$/, 'よ') : k.slice(0, -1);
    const nai = k === 'ない';
    if (form === 'polite') return { s: s + 'です', k: k + 'です' };
    if (form === 'mod') return { s, k };
    const m = { neg: 'くない', past: 'かった', pastneg: 'くなかった', te: 'くて', adv: 'く', noun: 'さ', sou: (ii || nai) ? 'さそう' : 'そう', ba: 'ければ' };
    return { s: stS + m[form], k: stK + m[form] };
  };
  root.JA = JA;
  if (typeof module !== 'undefined') module.exports = JA;
})(typeof window !== "undefined" ? window : globalThis);
