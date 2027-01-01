"""语法数据：各册课文「讲解/解説」里的语法点（课本例句 + 课本译文）、书末「语法项目」总表（初中两本）、
《日语基础知识总结》1、2 的正文（按页整理）。用法：tools/.venv/bin/python tools/build_grammar.py
输出：site/data/grammar.js（J.GRAMMAR = {points, tables, notes}）、work/tts/grammar.json
"""
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402
from build_lessons import particles, sentences  # noqa: E402
from furigana import furi  # noqa: E402

LB = ["c8n", "c9", "g1", "g2", "bj1", "bj2"]


def lessons(b):
    f = os.path.join(ROOT, "site", "data", f"lessons-{b}.js")
    if not os.path.exists(f):
        return []
    t = open(f, encoding="utf-8").read()
    return json.loads(t[t.index("] = ") + 4:].rstrip().rstrip(";"))["lessons"]


def tables(bid, src):
    rows = []
    for f in sorted(glob.glob(os.path.join(ROOT, "work", "vision", src, "v1", "p*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        if d.get("kind") != "grammar":
            continue
        sec = d["data"].get("section", "")
        for r in d["data"].get("rows", []):
            if not r.get("form"):
                continue
            ex = [e for e in r.get("examples", []) if e]
            rows.append({"sec": sec, "form": r["form"], "m": r.get("meaning", ""), "ex": [{"x": furi(e), "s": sentences(e)} for e in ex], "ref": r.get("ref", ""), "p": d["page"]})
    return rows


def jc_notes(bid):
    vs = sorted(glob.glob(os.path.join(ROOT, "work", "vision", bid, "v1", "p*.json")))
    if vs:  # 视觉转写（版式、注音保留得更好；与文字层核对见 docs/盘点报告.md）
        out = []
        for f in vs:
            d = json.load(open(f, encoding="utf-8"))
            out.append({"p": d["page"], "b": [{"t": b.get("t", "p"), "x": str(b.get("x", ""))} for b in d["data"].get("blocks", []) if str(b.get("x", "")).strip() and b.get("t") != "img"]})
        return out
    return jc_notes_text(bid)


def jc_notes_text(bid):
    t = open(os.path.join(ROOT, "work", "text", f"{bid}.txt"), encoding="utf-8").read()
    pages = re.split(r"=== p(\d+) ===\n", t)[1:]
    out = []
    for i in range(0, len(pages), 2):
        p, body = int(pages[i]), pages[i + 1]
        lines = [x.strip() for x in body.split("\n") if x.strip()]
        out.append({"p": p, "lines": lines})
    return out


def main():
    pts, tts = [], []
    for b in LB:
        for L in lessons(b):
            for s in L["secs"]:
                for g in s.get("g", []):
                    if not g["ex"] and not g["key"]:
                        continue
                    pid = f"g:{b}:{L['n']}:{g['n']}"
                    pts.append({"id": pid, "b": b, "l": L["n"], "lt": L["t"], "n": g["n"], "form": g["form"], "key": g["key"], "ex": g["ex"], "note": g["note"], "table": g["table"], "p": g.get("p")})
                    for e in g["key"] + g["ex"]:
                        for x in e["s"]:
                            tts.append([x, "N"])
    tb = {"c8n": tables("c8n", "c8n"), "c9": tables("c9", "c9v")}
    for rows in tb.values():
        for r in rows:
            for e in r["ex"]:
                for x in e["s"]:
                    tts.append([x, "N"])
    notes = {"jc1": jc_notes("jc1"), "jc2": jc_notes("jc2")}
    js = "/* 自动生成：tools/build_grammar.py。例句与译文均出自课本 */\nJ.GRAMMAR = " + json.dumps({"points": pts, "tables": tb, "notes": notes}, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(ROOT, "site", "data", "grammar.js"), "w", encoding="utf-8").write(js)
    json.dump(tts, open(os.path.join(ROOT, "work", "tts", "grammar.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("语法点", len(pts), {b: sum(p["b"] == b for p in pts) for b in LB}, "总表", {k: len(v) for k, v in tb.items()}, "朗读", len(tts), "KB", len(js) // 1024)


if __name__ == "__main__":
    main()
