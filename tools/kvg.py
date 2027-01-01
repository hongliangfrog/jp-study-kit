"""KanjiVG 笔顺数据读取（CC BY-SA 3.0，Ulrich Apel 等；网页「关于」页署名）。
strokes('あ') -> ['M…', 'M…', …]（按笔顺，坐标系 109×109）；没有数据返回 None
"""
import os
import re

KVG = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "work", "vendor", "kanjivg", "kanji")
_P = re.compile(r'<path[^>]*?id="kvg:[0-9a-f]+-s(\d+)"[^>]*?\sd="([^"]+)"', re.S)
_P2 = re.compile(r'<path[^>]*?\sd="([^"]+)"[^>]*?id="kvg:[0-9a-f]+-s(\d+)"', re.S)


def strokes(ch):
    f = os.path.join(KVG, f"{ord(ch):05x}.svg")
    if not os.path.exists(f):
        return None
    t = open(f, encoding="utf-8").read()
    got = [(int(n), d) for n, d in _P.findall(t)] + [(int(n), d) for d, n in _P2.findall(t)]
    got = sorted(dict(got).items())
    return [re.sub(r"\s+", " ", d).strip() for _, d in got] or None
