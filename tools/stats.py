"""统计全站内容数量（写总结报告用）。用法：tools/.venv/bin/python tools/stats.py"""
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import BOOKS, ROOT  # noqa: E402

D = os.path.join(ROOT, "site", "data")


def load(f, marker="] = "):
    t = open(f, encoding="utf-8").read()
    return json.loads(t[t.index(marker) + len(marker):].rstrip().rstrip(";"))


out = {}
words = {os.path.basename(f)[6:-3]: load(f) for f in glob.glob(os.path.join(D, "words-*.js"))}
out["单词（各册）"] = {k: len(v) for k, v in sorted(words.items())}
out["单词（去重后的知识点）"] = len({w[0] for v in words.values() for w in v})
les = {os.path.basename(f)[8:-3]: load(f)["lessons"] for f in glob.glob(os.path.join(D, "lessons-*.js"))}
out["课文"] = {k: {"课": len([L for L in v if isinstance(L["n"], int)]), "会话行": sum(1 for L in v for s in L["secs"] for b in s["b"] if b["t"] == "d"),
                  "句子": sum(len(b.get("s", [])) for L in v for s in L["secs"] for b in s["b"]), "语法点": sum(len(s.get("g", [])) for L in v for s in L["secs"])} for k, v in sorted(les.items())}
g = load(os.path.join(D, "grammar.js"), "J.GRAMMAR = ")
out["语法点（总）"] = len(g["points"])
out["语法总表条目"] = {k: len(v) for k, v in g["tables"].items()}
k = load(os.path.join(D, "kanji.js"), "J.KANJI = ") if False else None
t = open(os.path.join(D, "kanji.js"), encoding="utf-8").read()
out["汉字"] = len(json.loads(t[t.index("J.KANJI = ") + 10:t.index(";\nJ.KRULES")]))
out["假名（含浊音拗音）"] = len(load(os.path.join(D, "kana.js"), "J.KANA = "))
if os.path.exists(os.path.join(D, "reading.js")):
    out["分级读物"] = len(load(os.path.join(D, "reading.js"), "J.READING = "))
if os.path.exists(os.path.join(D, "exam.js")):
    e = load(os.path.join(D, "exam.js"), "J.EXAM = ")
    out["高考"] = {k: len(v) for k, v in e.items()}
if os.path.exists(os.path.join(D, "writing.js")):
    w = load(os.path.join(D, "writing.js"), "J.WRITING = ")
    out["写作"] = {k: len(v) for k, v in w.items()}
mp3 = glob.glob(os.path.join(ROOT, "site", "media", "audio", "*", "*.mp3"))
out["音频段数"] = len(mp3)
out["音频大小MB"] = round(sum(os.path.getsize(f) for f in mp3) / 1e6, 1)
out["3D 模型"] = [os.path.basename(f) for f in glob.glob(os.path.join(ROOT, "site", "media", "3d", "*.glb"))]
out["课本复刻"] = {"本": len(BOOKS), "页": len(glob.glob(os.path.join(ROOT, "site", "books", "*", "img", "p*.webp")))}
vis = glob.glob(os.path.join(ROOT, "work", "vision", "*", "v1", "p*.json"))
out["视觉转写页数"] = {b: len(glob.glob(os.path.join(ROOT, "work", "vision", b, "v1", "p*.json"))) for b in sorted({f.split("/")[-3] for f in vis})}
out["网站大小MB"] = round(sum(os.path.getsize(f) for f in glob.glob(os.path.join(ROOT, "site", "**", "*"), recursive=True) if os.path.isfile(f)) / 1e6, 1)
print(json.dumps(out, ensure_ascii=False, indent=1))
