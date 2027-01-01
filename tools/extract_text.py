"""有文字层的 PDF：抽出每页文字和每个字块的位置/字号（课本复刻文字层、注音识别、内容抽取都用它）。
用法：tools/.venv/bin/python tools/extract_text.py [书号 ...]
输出：work/text/{书号}.txt（按页的纯文本，=== p12 === 分隔）、work/text/{书号}.spans.json（[[页, x0,y0,x1,y1, 字号, 文字], ...]，坐标为页宽高的百分比）
"""
import json
import os
import sys

import pymupdf

sys.path.insert(0, os.path.dirname(__file__))
from books import BOOKS, ROOT, pdf_path  # noqa: E402

ids = sys.argv[1:] or [b[0] for b in BOOKS if b[4] == "text"]
os.makedirs(os.path.join(ROOT, "work", "text"), exist_ok=True)
for bid in ids:
    d = pymupdf.open(pdf_path(bid))
    txt, spans = [], []
    for i, pg in enumerate(d):
        W, H = pg.rect.width, pg.rect.height
        txt.append(f"=== p{i + 1} ===\n" + pg.get_text())
        for b in pg.get_text("dict")["blocks"]:
            for ln in b.get("lines", []):
                for s in ln["spans"]:
                    t = s["text"]
                    if not t.strip():
                        continue
                    x0, y0, x1, y1 = s["bbox"]
                    spans.append([i + 1, round(x0 / W * 100, 2), round(y0 / H * 100, 2), round(x1 / W * 100, 2), round(y1 / H * 100, 2), round(s["size"], 1), t])
    open(os.path.join(ROOT, "work", "text", f"{bid}.txt"), "w", encoding="utf-8").write("\n".join(txt))
    json.dump(spans, open(os.path.join(ROOT, "work", "text", f"{bid}.spans.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print(bid, d.page_count, "页", len(spans), "块")
