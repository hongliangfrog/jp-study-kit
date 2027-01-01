"""书目总表：每本书的名称、分组、页数、页码偏移、单元/课的标题、各模块有多少内容。可重复运行。
输出：site/data/catalog.js（J.BOOKS、J.GROUPS）
"""
import glob
import json
import os
import re
import sys

import pymupdf

sys.path.insert(0, os.path.dirname(__file__))
from books import BOOKS, ROOT, pdf_path  # noqa: E402

GROUPS = ["初中教材", "高中教材", "标准日本语", "高考专项", "单词与基础"]
# 页码偏移（PDF 页 = 书页 + OFF），核对方法：看页脚印的页码
OFF = {"c8n": 7, "c8": 8, "c9": 3, "c9v": -223, "g1": 9, "g2": 9}
NOTE = {"c8": "与「初中日语 八年级（新改版）」是同一本书的另一份扫描件", "c9v": "九年级课本书末的词汇表和语法项目（第 224–260 页）",
        "c8n": "人教版义务教育教科书 2025 年 6 月第 1 版", "c9": "人教版义务教育教科书（2024），扫描件不含书末附录"}
# 课次标题（扫描件课本目录页手工核对）
TITLES = {
    "c8n": ["夏休みの思い出", "さまざまな食べ物", "多彩な部活動", "小さな発見", "すてきな漢字", "好きな歴史人物", "学校生活のマナー", "充実した実践活動", "わたしたちの町", "ウイルス感染の予防", "危ない「来客」", "自然環境とわたしたちの生活"],
    "c9": ["感謝の気持ち", "ホームステイ", "日本語学習交流会", "俳句", "身近な中国剪紙", "小さな架け橋", "インターネットの利用状況", "温かさと温かみ", "明るい未来", "ハイブリッド稲の父", "動物たちの楽園", "北斗衛星測位システム"],
    "g1": ["おじぎ", "部活の選択", "自分にできるボランティア活動", "健康的な生活習慣"],
}
UNITS = {
    "c8n": [("第一单元 多彩体验", 1, 3), ("第二单元 文化传承", 4, 6), ("第三单元 责任担当", 7, 9), ("第四单元 人与自然", 10, 12)],
    "c9": [("第一单元 和谐交往", 1, 3), ("第二单元 交流互鉴", 4, 6), ("第三单元 关注现实", 7, 9), ("第四单元 探索未来", 10, 12)],
    "g1": [("单元一", 1, 4)], "g2": [("单元二", 5, 8)],
}


def g_titles(bid):
    sp = json.load(open(os.path.join(ROOT, "work", "text", f"{bid}.spans.json"), encoding="utf-8"))
    out = []
    for s in sp:
        if s[5] >= 27 and s[0] >= 10 and not re.match(r"^(第\d|付録|日语)", s[6].strip()) and len(s[6].strip()) > 1:
            if not out or out[-1] != s[6].strip():
                out.append(s[6].strip())
    return out


def vision_titles(bid):
    """从视觉转写里找「第N課 标题」"""
    got = {}
    for f in sorted(glob.glob(os.path.join(ROOT, "work", "vision", bid, "v1", "p*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        for b in (d["data"].get("blocks") or []):
            if b.get("t") == "h":
                m = re.match(r"^\s*第\s*(\d+)\s*[課课]\s*(.+)$", b.get("x", ""))
                if m and int(m.group(1)) not in got:
                    got[int(m.group(1))] = (m.group(2).strip(), d["page"])
    return got


def main():
    out = []
    for bid, pre, title, group, kind in BOOKS:
        d = pymupdf.open(pdf_path(bid))
        rec = {"id": bid, "t": title, "g": group, "kind": kind, "pages": d.page_count, "off": OFF.get(bid), "note": NOTE.get(bid, "")}
        wf = os.path.join(ROOT, "site", "data", f"words-{'c9' if bid == 'c9v' else bid}.js")
        if os.path.exists(wf) and bid != "c9v":
            t = open(wf, encoding="utf-8").read()
            rec["words"] = len(json.loads(t[t.index("] = ") + 4:].rstrip().rstrip(";")))
        lf = os.path.join(ROOT, "site", "data", f"lessons-{bid}.js")
        if os.path.exists(lf):
            t = open(lf, encoding="utf-8").read()
            ls = json.loads(t[t.index("] = ") + 4:].rstrip().rstrip(";"))["lessons"]
            rec["lessons"] = [{"n": L["n"], "t": re.sub(r"\{([^|{}]+)\|[^{}]+\}", r"\1", L["t"]), "p": L["p0"]} for L in ls if isinstance(L["n"], int)]
            if bid in UNITS:
                rec["units"] = [{"t": t, "a": a, "b": b} for t, a, b in UNITS[bid]]
            out.append(rec)
            continue
        titles = TITLES.get(bid) or (g_titles(bid) if bid in ("g2",) else None)
        if bid == "g2":
            titles = titles[:4]
        vt = vision_titles(bid) if kind == "scan" else {}
        if titles or vt:
            base = 5 if bid == "g2" else 1
            les = []
            for i, t in enumerate(titles or []):
                n = i + base
                les.append({"n": n, "t": t, "p": vt.get(n, (None, None))[1]})
            if not titles:
                les = [{"n": n, "t": t, "p": p} for n, (t, p) in sorted(vt.items())]
            rec["lessons"] = les
        if bid in UNITS:
            rec["units"] = [{"t": t, "a": a, "b": b} for t, a, b in UNITS[bid]]
        out.append(rec)
    js = "/* 自动生成：tools/build_catalog.py */\nJ.GROUPS = " + json.dumps(GROUPS, ensure_ascii=False) + ";\nJ.BOOKS = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(ROOT, "site", "data", "catalog.js"), "w", encoding="utf-8").write(js)
    for r in out:
        print(r["id"], r["pages"], r.get("words"), [x["t"] for x in r.get("lessons", [])][:5])


if __name__ == "__main__":
    main()
