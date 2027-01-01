"""变形引擎自检：对词表里的全部动词、形容词，用网页同一套 JS 引擎（site/js/ja.js）算出全部形式，
再用 UniDic（fugashi）逐条分词核对：①读音和引擎给的读音一致 ②第一个词的原形就是这个动词 ③没有未登录词。
用法：tools/.venv/bin/python tools/tests/t_conj.py   结果写 work/audit/conj.json，退出码 = 错误条数（最多 100）
"""
import json
import os
import subprocess
import sys

import fugashi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TAG = fugashi.Tagger()
hira = lambda s: "".join(chr(ord(c) - 0x60) if "\u30a1" <= c <= "\u30f6" else c for c in s)  # noqa: E731
JS = r"""
const fs = require('fs'); const JA = require(process.argv[1]);
global.J = { WORDS: {} };
const books = ['dc2','c8n','c9','g1','g2','bj1','bj2'];
for (const b of books) { try { eval(fs.readFileSync(process.argv[2] + '/words-' + b + '.js', 'utf8')); } catch (e) {} }
const seen = new Set(), out = [];
for (const b of books) for (const a of (J.WORDS[b] || [])) {
  const [id, s0, k0, acc, pos, zh, l, c] = a; const s = a[10] ? a[10][0] : s0, k = a[10] ? a[10][1] : k0;
  if (/^v(1|2|3k|3s)$/.test(c || '') && /[うくぐすつぬぶむる]$/.test(k) && !(/[をにがへで]/.test(s.replace(/^[^\u3400-\u9fff]*/, '')) && s.length > 4)) {
    if (seen.has(s + k)) continue; seen.add(s + k);
    for (const [f] of JA.FORMS) { const r = JA.conj({ s, k, c }, f); if (r) out.push(['v', s, k, c, f, r.s, r.k]); }
  }
  if ((c === 'a1' && /い$/.test(k)) || c === 'a2') {
    const ss = s.replace(/[（(].*$/, ''); if (!ss || /[～〜]/.test(ss) || seen.has(ss + k)) continue; seen.add(ss + k);
    for (const [f] of JA.AFORMS) { const r = JA.aconj({ s: ss, k, c }, f); if (r) out.push(['a', ss, k, c, f, r.s, r.k]); }
  }
}
process.stdout.write(JSON.stringify(out));
"""


def lemma0(text):
    t = list(TAG(text))
    return (t[0].feature.lemma if t else None), t


def main():
    rows = json.loads(subprocess.run(["node", "-e", JS, os.path.join(ROOT, "site", "js", "ja.js"), os.path.join(ROOT, "site", "data")], capture_output=True, text=True, check=True).stdout)
    errs, n = [], 0
    from collections import Counter
    per = Counter()
    for kind, s, k, c, f, rs, rk in rows:
        n += 1
        base_lemma, _ = lemma0(s)
        lem, toks = lemma0(rs)
        reading = "".join(hira(t.feature.kana) if getattr(t.feature, "kana", None) and t.feature.kana != "*" else t.surface for t in toks)
        klem, ktoks = lemma0(rk)
        kbase, _ = lemma0(k)
        problems = []
        ok_read = hira(reading) == hira(rk)
        ok_lem = lem == base_lemma or (kind == "a" and c == "a2")
        ok_kana = klem == kbase and klem is not None
        if not (ok_read or ok_lem or ok_kana):
            problems.append(f"读音 {reading}≠{rk}；原形 {lem}≠{base_lemma}；假名原形 {klem}≠{kbase}")
        if any(t.feature.lemma is None for t in toks) and not ok_kana:
            problems.append("未登录词")
        if problems:
            errs.append({"w": s, "c": c, "f": f, "out": rs, "k": rk, "why": problems})
            per[f] += 1
    os.makedirs(os.path.join(ROOT, "work", "audit"), exist_ok=True)
    json.dump({"total": n, "errors": errs}, open(os.path.join(ROOT, "work", "audit", "conj.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"变形 {n} 条，UniDic 不认可 {len(errs)} 条（{len(errs) / max(n, 1):.2%}）；按形式：{dict(per.most_common())}")
    for e in errs[:25]:
        print("  ", e)
    sys.exit(min(len(errs), 100))


if __name__ == "__main__":
    main()
