"""自动注音：给没有注音的日文加 {漢字|かな}。读音优先用课本词表里的写法（全站词表），其次 UniDic 按上下文分词的读音。
课本原有的注音 {x|y} 原样保留。日本/日本語/日本人 统一读 にほん（课本读法）。
furi(text) -> 带注音的文本；tokens(text) -> [(表层, 读音, 词性大类, 词性细类)]
"""
import glob
import json
import os
import re

import fugashi

from books import ROOT


def KD():
    from kanjidic import load
    return load()

TAG = fugashi.Tagger()
hira = lambda s: "".join(chr(ord(c) - 0x60) if "\u30a1" <= c <= "\u30f6" else c for c in s)  # noqa: E731
KJ = re.compile(r"[\u3400-\u9fff々〆]")
RUBY = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")
OVERRIDE = {"日本": "にほん", "日本語": "にほんご", "日本人": "にほんじん", "私": "わたし", "今日": "きょう", "明日": "あした", "一人": "ひとり", "二人": "ふたり", "何人": "なんにん", "大人": "おとな", "上手": "じょうず", "下手": "へた"}
_VOC = None


def vocab():
    """全站词表：写法 → 假名（同一个写法有多种读法的不用）"""
    global _VOC
    if _VOC is None:
        m = {}
        for f in glob.glob(os.path.join(ROOT, "site", "data", "words-*.js")):
            t = open(f, encoding="utf-8").read()
            for w in json.loads(t[t.index("] = ") + 4:].rstrip().rstrip(";")):
                ja, kana = w[1], w[2]
                if KJ.search(ja) and not re.search(r"[～〜・/（(]", ja) and len(ja) >= 2:
                    m.setdefault(ja, set()).add(hira(kana))
        _VOC = {k: next(iter(v)) for k, v in m.items() if len(v) == 1}
        _VOC.update(OVERRIDE)
    return _VOC


def _ruby_word(surface, reading):
    """把一个词的读音按送假名对齐：食べ/たべ → {食|た}べ"""
    if not KJ.search(surface) or not reading:
        return surface
    r = hira(reading)
    a, b = 0, len(surface)
    ra, rb = 0, len(r)
    while a < b and not KJ.search(surface[a]) and ra < rb and hira(surface[a]) == r[ra]:
        a += 1
        ra += 1
    while b > a and not KJ.search(surface[b - 1]) and rb > ra and hira(surface[b - 1]) == r[rb - 1]:
        b -= 1
        rb -= 1
    if ra >= rb:
        return surface
    return surface[:a] + "{" + surface[a:b] + "|" + r[ra:rb] + "}" + surface[b:]


def tokens(text):
    out = []
    for t in TAG(text):
        f = t.feature
        k = f.kana if getattr(f, "kana", None) and f.kana != "*" else t.surface
        out.append((t.surface, hira(k), getattr(f, "pos1", ""), getattr(f, "pos2", "")))
    return out


def furi(text):
    """保留原有注音，其余部分自动注音"""
    parts, last = [], 0
    from kanjidic import plausible
    ms = list(RUBY.finditer(text))
    bad = set()
    for i, m in enumerate(ms):  # 读音里片假名和平假名混在一起 → 相邻两个注音错位了，两个都不要
        r = m.group(2)
        if re.search(r"[\u30a1-\u30fa]", r) and re.search(r"[\u3041-\u3096]", r):
            bad.add(i)
            if i and ms[i - 1].end() == m.start():
                bad.add(i - 1)
    for i, m in enumerate(ms):
        parts.append(("raw", text[last:m.start()]))
        a, r = m.group(1), m.group(2)
        # 转写来的注音逐个核对：和汉字读音对不上（如 {上海|シャン}{事務所|ハイじむしょ} 这种错位）就丢掉，改用自动注音
        ok = i not in bad and (re.search(r"[0-9０-９]", a) or plausible(a, r)) or i not in bad and (re.fullmatch(r"[\u30a0-\u30ff]+", r) and len(a) <= 4 and len(r) >= len(a))
        parts.append(("keep", m.group(0)) if ok else ("raw", a))
        last = m.end()
    parts.append(("raw", text[last:]))
    merged = []
    for kind, x in parts:
        if merged and kind == "raw" and merged[-1][0] == "raw":
            merged[-1] = ("raw", merged[-1][1] + x)
        else:
            merged.append((kind, x))
    parts = merged
    voc = vocab()
    out = []
    for kind, s in parts:
        if kind == "keep" or not KJ.search(s):
            out.append(s)
            continue
        toks = tokens(s)
        i = 0
        while i < len(toks):
            hit = None
            for L in range(min(4, len(toks) - i), 0, -1):  # 先用课本词表里的长词
                surf = "".join(x[0] for x in toks[i:i + L])
                if surf in voc and KJ.search(surf):
                    hit = (L, _ruby_word(surf, voc[surf]))
                    break
            if hit:
                out.append(hit[1])
                i += hit[0]
            else:
                out.append(_ruby_word(toks[i][0], toks[i][1]))
                i += 1
    res = "".join(out)
    res = re.sub(r"\{何\|なん\}(?=[をがもへや])", "{何|なに}", res)  # 何を・何が・何も 读 なに
    res = re.sub(r"\{([降下])\|(?:ふ|くだ)\}り(?=[てたまなるれよ])", r"{\1|お}り", res)  # 降りる・下りる（二类）读 おり
    # 读音末尾和后面紧跟的假名重复（{泳|およぐ}ぐ）→ 去掉重复
    def trim(m):
        base, rd, tail = m.group(1), m.group(2), m.group(3)
        if len(base) != 1:
            return m.group(0)
        kun = (KD().get(base) or {}).get("kun", [])
        for n in range(min(len(tail), len(rd) - 1), 0, -1):
            # 只有词典里这个字的训读正好是「读音.送假名」时才去掉（泳 およ.ぐ），避免误伤 {今|いま}まで
            if rd.endswith(tail[:n]) and any(k.replace("-", "") == rd[:-n] + "." + rd[-n:] or k.replace("-", "").startswith(rd[:-n] + "." + rd[-n:]) for k in kun):
                return "{" + base + "|" + rd[:-n] + "}" + tail
        return m.group(0)
    res = re.sub(r"\{([^|{}]+)\|([^{}]+)\}([\u3041-\u3096]+)", trim, res)
    return res


def plain(s):
    return RUBY.sub(r"\1", s)
