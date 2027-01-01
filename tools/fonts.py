"""字体子集：扫描网站里用到的全部字符，给 Klee One（学习用字，教科书体）和 Noto Sans JP（界面日文）做 woff2 子集。
每次加了新内容都要重跑（后跑的包含先跑的）。用法：tools/.venv/bin/python tools/fonts.py
输出：site/media/fonts/klee-400.woff2、klee-600.woff2、notojp.woff2、chars.txt
"""
import glob
import os
import sys

from fontTools import subset

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402

V = os.path.join(ROOT, "work", "vendor")
OUT = os.path.join(ROOT, "site", "media", "fonts")
files = [f for pat in ("site/*.html", "site/js/**/*.js", "site/data/**/*.js", "site/css/*.css") for f in glob.glob(os.path.join(ROOT, pat), recursive=True)]
files = [f for f in files if "/kvg/" not in f and "audio-" not in os.path.basename(f)]
chars = set()
for f in files:
    chars |= set(open(f, encoding="utf-8", errors="ignore").read())
# 全部假名、标点、全角字母数字、常用符号
for a, b in ((0x20, 0x7E), (0x3000, 0x30FF), (0xFF01, 0xFF5E), (0x2010, 0x2027), (0x2460, 0x24FF), (0x31F0, 0x31FF)):
    chars |= {chr(c) for c in range(a, b + 1)}
chars = {c for c in chars if ord(c) >= 0x20 and not (0xD800 <= ord(c) <= 0xDFFF)}
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, "chars.txt"), "w", encoding="utf-8").write("".join(sorted(chars)))
text = "".join(sorted(chars))
for src, dst in (("KleeOne-Regular.ttf", "klee-400.woff2"), ("KleeOne-SemiBold.ttf", "klee-600.woff2"), ("NotoSansJP[wght].ttf", "notojp.woff2")):
    opt = subset.Options()
    opt.flavor = "woff2"
    opt.layout_features = ["*"]
    opt.name_IDs = ["*"]
    opt.notdef_outline = True
    font = subset.load_font(os.path.join(V, src), opt)
    sub = subset.Subsetter(opt)
    sub.populate(text=text)
    sub.subset(font)
    subset.save_font(font, os.path.join(OUT, dst), opt)
    print(dst, os.path.getsize(os.path.join(OUT, dst)) // 1024, "KB")
print("字符", len(chars))
