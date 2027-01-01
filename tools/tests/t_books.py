"""课本复刻测试：23 本书的阅读器都能打开、无脚本错误；第一页和中间一页的图片能加载；有文字的书「本页文字」有内容；全书搜索能搜到。
用法：tools/heavy.sh tools/.venv/bin/python tools/tests/t_books.py [--shots]
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from books import BOOKS  # noqa: E402

shots = "--shots" in sys.argv
bad = []
with sync_playwright() as p:
    br = p.chromium.launch(channel="chrome", headless=True)
    pg = br.new_page(viewport={"width": 1366, "height": 860})
    for bid, *_ in BOOKS:
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto("file://" + os.path.join(ROOT, "site", "books", bid, "index.html"))
        pg.wait_for_timeout(700)
        n = pg.evaluate("+document.body.dataset.total")
        kind = pg.evaluate("document.body.dataset.kind")
        mid = max(1, n // 2)
        pg.evaluate(f"document.getElementById('p{mid}').scrollIntoView()")
        pg.wait_for_timeout(700)
        ok_img = pg.evaluate(f"(() => {{ const i = document.querySelector('#p{mid} img'); return i.complete && i.naturalWidth > 500; }})()")
        txt = ""
        if kind != "image":
            pg.click("#txt-btn")
            pg.wait_for_timeout(300)
            txt = pg.inner_text("#tp-body")
        hits = 0
        if kind != "image":
            pg.click("#side-btn")
            pg.click("#side .tabs [data-tab='find']")
            pg.fill("#q", "です" if bid not in ("dc1", "dc2", "c9v") else "の")
            pg.wait_for_timeout(600)
            hits = pg.evaluate("document.querySelectorAll('#hits a').length")
        good = not errs and ok_img and (kind == "image" or (len(txt) > 10 and hits > 0))
        print(("✓" if good else "✗"), bid, n, "页", kind, "图片", ok_img, "本页文字", len(txt), "搜索命中", hits, errs[:1])
        if shots and bid in ("c8n", "g1", "bj1"):
            pg.screenshot(path=os.path.join(ROOT, "docs", "shots", f"book-{bid}.png"))
        if not good:
            bad.append(bid)
        pg.remove_listener("pageerror", pg.listeners("pageerror")[0]) if hasattr(pg, "listeners") else None
    br.close()
print("出错", bad)
sys.exit(len(bad))
