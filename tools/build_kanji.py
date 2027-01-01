"""汉字数据：本站词汇里出现的全部汉字 → 音读、训读、拼音、笔画、简体字形、例词、笔顺；
另外算出「普通话 → 音读」的规律统计（每条规律都用 KANJIDIC2 的拼音和音读逐字验证）。
用法：tools/.venv/bin/python tools/build_kanji.py
输出：site/data/kanji.js（J.KANJI 字典 + J.KRULES 规律 + J.KFORMS 字形对照），site/data/kvg/k00..k31.js（笔顺分桶，按需加载）
"""
import glob
import json
import os
import re
import sys
from collections import defaultdict

import opencc

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402
from kanjidic import hira, load  # noqa: E402
from kvg import strokes  # noqa: E402

J2T, T2S = opencc.OpenCC("jp2t"), opencc.OpenCC("t2s")
BOOK_ORDER = ["c8n", "c9", "g1", "g2", "dc1", "dc2", "bj1", "bj2", "bj3", "bj4"]


def words():
    out = {}
    for b in BOOK_ORDER:
        t = open(os.path.join(ROOT, "site", "data", f"words-{b}.js"), encoding="utf-8").read()
        out[b] = json.loads(t[t.index("] = ") + 4:].rstrip().rstrip(";"))
    return out


def textbook_forms():
    """高中必修书末「日中汉字对照表」：日字［中字］"""
    pairs = {}
    for b in ("g1", "g2"):
        t = open(os.path.join(ROOT, "work", "text", f"{b}.txt"), encoding="utf-8").read()
        i = t.find("日中汉字对照表", t.find("付録") if "付録" in t else 0)
        seg = t[i:i + 4000]
        for j, c in re.findall(r"([\u3400-\u9fff])\s*［\s*([\u3400-\u9fff])\s*］", seg):
            pairs[j] = {"zh": c, "src": b}
    return pairs


def pinyin_parts(py):
    """'dong1' → (声母, 韵母)"""
    py = re.sub(r"\d", "", py.lower()).replace("ü", "v")
    m = re.match(r"^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw]?)(.*)$", py)
    return m.group(1), m.group(2)


RULES = [
    ("ng", "韵母以 -ng 结尾（ang eng ing ong）→ 音读多是长音（～う／～い）", lambda i, f: f.endswith("ng"), lambda on: on.endswith(("う", "い")) and not on.endswith(("つ", "く"))),
    ("n", "韵母以 -n 结尾（an en in un）→ 音读多以「ん」结尾", lambda i, f: f.endswith("n") and not f.endswith("ng"), lambda on: on.endswith("ん")),
    ("f", "声母 f → 音读多是は行（は ひ ふ へ ほ，含浊音ば行）", lambda i, f: i == "f", lambda on: on[:1] in "はひふへほばびぶべぼ"),
    ("h", "声母 h → 音读多是か行／が行（还有一部分是わ行）", lambda i, f: i == "h", lambda on: on[:1] in "かきくけこがぎぐげごわ"),
    ("r", "声母 r → 音读多是じ／に（にん じん にく ねつ……）", lambda i, f: i == "r", lambda on: on[:1] in "じにぬねによ" or on.startswith(("じゅ", "じょ", "にゅ", "にょ"))),
    ("w", "声母 w（古「微」母）→ 音读多是ば行／ま行或わ", lambda i, f: i == "w" and not f.startswith("o"), lambda on: on[:1] in "ばびぶべぼまみむめもわ"),
    ("zh", "声母 zh ch sh → 音读多是さ行／た行（しゅ ちゅ しょ ちょ……）", lambda i, f: i in ("zh", "ch", "sh"), lambda on: on[:1] in "さしすせそざじずぜぞたちつてとだぢづでど"),
    ("jqx", "声母 j q x → 音读多是か行或さ行", lambda i, f: i in ("j", "q", "x"), lambda on: on[:1] in "かきくけこがぎぐげごさしすせそざじずぜぞ"),
]


def main():
    W = words()
    D = load()
    ex = defaultdict(list)
    for b in BOOK_ORDER:
        for w in W[b]:
            for c in set(re.findall(r"[\u3400-\u9fff々]", w[1])):
                if c == "々":
                    continue
                if len(ex[c]) < 8 and all(e[0] != w[1] for e in ex[c]):
                    ex[c].append([w[1], w[2], w[5][:24], b])
    forms = textbook_forms()
    K, buckets, nostroke = {}, defaultdict(dict), []
    for c, es in ex.items():
        d = D.get(c, {})
        zh = T2S.convert(J2T.convert(c))
        rec = {"on": [hira(x) for x in d.get("on", [])], "kun": d.get("kun", [])[:8], "py": d.get("py", [])[:3], "sc": d.get("sc", 0), "j": d.get("j", 0), "g": d.get("g", 0),
               "zh": zh if zh != c else "", "ex": es}
        if c in forms:
            rec["tb"] = forms[c]["zh"]  # 课本对照表里写明的中文字形（有的码位相同、只是字形不同，如 差 象）
        K[c] = rec
        st = strokes(c)
        if st:
            buckets[ord(c) % 32][c] = st
        else:
            nostroke.append(c)
    # 普通话 → 音读规律：逐字验证
    krules = []
    for rid, desc, cond, test in RULES:
        hit, miss = [], []
        for c, r in K.items():
            if not r["py"] or not r["on"]:
                continue
            i, f = pinyin_parts(r["py"][0])
            if not cond(i, f):
                continue
            (hit if any(test(o) for o in r["on"]) else miss).append(c)
        hit.sort(key=lambda c: -len(K[c]["ex"]))
        krules.append({"id": rid, "d": desc, "n": len(hit) + len(miss), "ok": len(hit), "hit": hit[:60], "miss": miss[:20]})
    os.makedirs(os.path.join(ROOT, "site", "data", "kvg"), exist_ok=True)
    for k, v in buckets.items():
        open(os.path.join(ROOT, "site", "data", "kvg", f"k{k:02d}.js"), "w", encoding="utf-8").write(
            "/* KanjiVG（CC BY-SA 3.0）笔顺 */\nObject.assign(J.KVG = J.KVG || {}, " + json.dumps(v, ensure_ascii=False, separators=(",", ":")) + ");\n")
    diff = {c: r["zh"] or r.get("tb") for c, r in K.items() if r["zh"] or r.get("tb")}
    js = ("/* 自动生成：tools/build_kanji.py。读音：KANJIDIC2（EDRDG，CC BY-SA 4.0）；简体对照：OpenCC + 人教版高中必修「日中汉字对照表」 */\n"
          f"J.KANJI = {json.dumps(K, ensure_ascii=False, separators=(',', ':'))};\nJ.KRULES = {json.dumps(krules, ensure_ascii=False, separators=(',', ':'))};\n"
          f"J.KFORMS = {json.dumps(diff, ensure_ascii=False, separators=(',', ':'))};\n")
    open(os.path.join(ROOT, "site", "data", "kanji.js"), "w", encoding="utf-8").write(js)
    print(f"汉字 {len(K)} 个，有笔顺 {len(K) - len(nostroke)}，缺笔顺 {len(nostroke)} {''.join(nostroke[:30])}；字形不同 {len(diff)}；js {len(js) // 1024} KB")
    for r in krules:
        print(f"  规律 {r['id']}: {r['ok']}/{r['n']} = {r['ok'] / max(1, r['n']):.0%}  例 {''.join(r['hit'][:12])}  例外 {''.join(r['miss'][:8])}")


if __name__ == "__main__":
    main()
