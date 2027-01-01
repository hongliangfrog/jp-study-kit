"""给每本书的若干页出小图，拼成联系表（contact sheet），用来盘点书的内容和结构。
用法：python3 tools/peek.py 书号 [页1,页2,...]   输出 work/peek/{书号}.jpg
"""
import os
import sys

import pymupdf
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT, pdf_path  # noqa: E402

bid = sys.argv[1]
d = pymupdf.open(pdf_path(bid))
n = d.page_count
pages = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else sorted(set([1, 2, 3, 4, 5, 6, 8, 10, 14, 20, n // 3, n // 2, 2 * n // 3, n - 10, n - 3, n]))
pages = [p for p in pages if 1 <= p <= n]
W = 300
tiles = []
for p in pages:
    pg = d[p - 1]
    z = W / pg.rect.width
    pix = pg.get_pixmap(matrix=pymupdf.Matrix(z, z))
    im = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    dr = ImageDraw.Draw(im)
    dr.rectangle([0, 0, 46, 18], fill=(200, 0, 0))
    dr.text((4, 3), f"p{p}", fill=(255, 255, 255))
    tiles.append(im)
cols = 6
H = max(t.height for t in tiles)
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * W, rows * H), "white")
for i, t in enumerate(tiles):
    sheet.paste(t, ((i % cols) * W, (i // cols) * H))
out = os.path.join(ROOT, "work", "peek", f"{bid}.jpg")
sheet.save(out, quality=80)
print(out, n)
