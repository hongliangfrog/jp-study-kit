"""课本复刻第 2 步：每本书一个网页（高清页面图 + 文字）。有文字层的书叠透明文字（能选中、能搜索）；
扫描书在侧栏显示这一页的转写文字（视觉大模型逐字转写），也能全书搜索。目录来自 catalog。
用法：tools/.venv/bin/python tools/build_books.py [书号 ...]
输出：site/books/{书号}/index.html、text.js；共用 site/books/viewer.css、viewer.js
"""
import glob
import html
import json
import os
import re
import sys

import pymupdf

sys.path.insert(0, os.path.dirname(__file__))
from books import BOOKS, ROOT, pdf_path  # noqa: E402

RUBY = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")


def catalog():
    t = open(os.path.join(ROOT, "site", "data", "catalog.js"), encoding="utf-8").read()
    return {b["id"]: b for b in json.loads(t[t.index("J.BOOKS = ") + 10:].rstrip().rstrip(";"))}


def vision_pages(bid):
    out = {}
    for f in sorted(glob.glob(os.path.join(ROOT, "work", "vision", bid, "v1", "p*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        lines = []
        dd = d["data"]
        for b in dd.get("blocks") or []:
            t, x = b.get("t"), str(b.get("x", ""))
            if t == "img":
                lines.append(f"［插图：{x}］")
            elif t == "d":
                lines.append(f"{b.get('sp', '')}：{x}")
            elif t == "w":
                lines.append(f"{b.get('kana', '')}{b.get('acc', '')} 【{b.get('kanji', '')}】 {b.get('pos', '')} {b.get('zh', '')}")
            elif t == "h":
                lines.append("■ " + x)
            else:
                lines.append(x)
        for r in dd.get("rows") or []:
            if "form" in r:
                lines.append(f"{r.get('form', '')}｜{r.get('meaning', '')}｜{' / '.join(r.get('examples', []))}｜{r.get('ref', '')}")
            else:
                lines.append(f"{'*' if r.get('star') else ''}{r.get('kana', '')} {r.get('acc', '')} 【{r.get('kanji', '')}】 {r.get('pos', '')} {r.get('zh', '')} {r.get('ref', '')}")
        out[d["page"]] = "\n".join(lines)
    return out


def spans(bid):
    f = os.path.join(ROOT, "work", "text", f"{bid}.spans.json")
    if not os.path.exists(f):
        return {}
    out = {}
    for s in json.load(open(f, encoding="utf-8")):
        out.setdefault(s[0], []).append([s[1], s[2], s[3], s[4], s[5], s[6]])
    return out


def main():
    cat = catalog()
    ids = sys.argv[1:] or [b[0] for b in BOOKS]
    for bid in ids:
        info = cat[bid]
        n = info["pages"]
        d = os.path.join(ROOT, "site", "books", bid)
        sp, vp = spans(bid), vision_pages(bid)
        txt = {"sp": sp, "v": vp}
        open(os.path.join(d, "text.js"), "w", encoding="utf-8").write("window.BOOKTEXT = " + json.dumps(txt, ensure_ascii=False, separators=(",", ":")) + ";\n")
        toc = []
        off = info.get("off")
        for L in info.get("lessons") or []:
            if L.get("p"):
                toc.append((L["p"], f"第{L['n']}課 {L['t']}"))
        doc = pymupdf.open(pdf_path(bid))
        hs = [round(1100 * pg.rect.height / pg.rect.width) for pg in doc]
        pages = "\n".join(f'<section class="page" id="p{i}" data-n="{i}"><img src="img/p{i:03d}.webp" loading="lazy" decoding="async" alt="第 {i} 页" width="1100" height="{hs[i - 1]}"><div class="txt"></div></section>' for i in range(1, n + 1))
        thumbs = "".join(f'<a href="#p{i}"><img src="img/t{i:03d}.webp" loading="lazy" alt=""><i>{i}</i></a>' for i in range(1, n + 1))
        tocs = "".join(f'<a href="#p{p}">{html.escape(t)}<small>p.{p}</small></a>' for p, t in toc) or '<p class="muted">（没有目录，用缩略图或搜索）</p>'
        kind = "text" if sp else ("vision" if vp else "image")
        page = f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(info['t'])} · 原书</title><link rel="stylesheet" href="../viewer.css"></head>
<body data-total="{n}" data-kind="{kind}" data-off="{off if off is not None else ''}">
<header class="bar"><a class="home" href="../../index.html#/shelf" title="回到书架">← 书架</a><button id="side-btn" title="目录 / 缩略图 / 搜索">☰</button>
<h1>{html.escape(info['t'])}<small>{html.escape(info['g'])} · {n} 页{' · ' + html.escape(info['note']) if info.get('note') else ''}</small></h1>
<div class="nav"><button id="prev" title="上一页 (←)">‹</button><input id="pg" type="number" min="1" max="{n}" value="1"><span>/ {n}</span><button id="next" title="下一页 (→)">›</button></div>
<div class="zoom"><button id="zout">−</button><button id="zfit">适宽</button><button id="zin">+</button></div>
<button id="txt-btn" class="{'' if kind != 'image' else 'hide'}" title="显示这一页的文字">文</button></header>
<aside id="side"><div class="tabs"><button data-tab="toc" class="on">目录</button><button data-tab="thumbs">页面</button><button data-tab="find">搜索</button></div>
<nav id="toc">{tocs}</nav><nav id="thumbs" hidden>{thumbs}</nav><div id="find" hidden><input id="q" placeholder="搜日文或中文" lang="ja"><div id="hits"></div></div></aside>
<aside id="tpanel" hidden><div class="th"><b>本页文字</b><span id="tp-src"></span><button id="tp-x">✕</button></div><div id="tp-body" lang="ja"></div></aside>
<main id="doc">{pages}</main>
<script src="text.js"></script><script src="../viewer.js"></script></body></html>"""
        open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(page)
        print(bid, n, "页", kind, "目录", len(toc))


if __name__ == "__main__":
    main()
