"""课本复刻第 1 步：把每本 PDF 的每一页渲染成 WebP（正文图 + 缩略图）。可断点续跑，按时间预算分段。
用法：tools/heavy.sh tools/.venv/bin/python tools/render_pages.py [书号 ...] [--budget 秒]
输出：site/books/{书号}/img/p001.webp（宽 1100）、t001.webp（宽 160）
"""
import argparse
import io
import os
import sys
import time

import pymupdf
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from books import BOOKS, ROOT, pdf_path  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("books", nargs="*")
ap.add_argument("--budget", type=int, default=840)
ap.add_argument("--width", type=int, default=1100)
a = ap.parse_args()
ids = a.books or [b[0] for b in BOOKS]
t0 = time.time()
total = 0
for bid in ids:
    d = pymupdf.open(pdf_path(bid))
    out = os.path.join(ROOT, "site", "books", bid, "img")
    os.makedirs(out, exist_ok=True)
    for i in range(d.page_count):
        if time.time() - t0 > a.budget:
            print(f"[render] 时间到，本次 {total} 页，停在 {bid} p{i + 1}", flush=True)
            sys.exit(0)
        f = os.path.join(out, f"p{i + 1:03d}.webp")
        if os.path.exists(f) and os.path.exists(f.replace("/p", "/t")):
            continue
        pg = d[i]
        z = a.width / pg.rect.width
        pix = pg.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False)
        im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
        im.save(f + ".part", "WEBP", quality=74, method=4)
        os.replace(f + ".part", f)
        th = im.copy()
        th.thumbnail((160, 260))
        th.save(f.replace("/p", "/t"), "WEBP", quality=55)
        total += 1
    print(f"[render] {bid} 完成 {d.page_count} 页", flush=True)
print(f"[render] 全部完成，本次 {total} 页，用时 {time.time() - t0:.0f}s", flush=True)
print("ALL_DONE", flush=True)
