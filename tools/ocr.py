"""扫描版 PDF 文字识别（PaddleOCR PP-OCRv5，支持中日文混排），结果按页存 JSON，可断点续跑。
用法：python tools/ocr.py 书号 [起始页-结束页] [--model v5m|v6m] [--budget 秒]
输出：work/ocr/{书号}/p0001.json = {"w":图宽,"h":图高,"lines":[[x0,y0,x1,y1,文字,置信度],...]}
重任务：请用 tools/heavy.sh 包起来跑；--budget 到时自动停（默认 840 秒），下次接着做。
"""
import argparse
import json
import os
import sys
import time

os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")
os.environ.setdefault("OMP_NUM_THREADS", "2")
import numpy as np  # noqa: E402
import pymupdf  # noqa: E402

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT, pdf_path  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("book")
ap.add_argument("range", nargs="?", default="")
ap.add_argument("--model", default="v5m")
ap.add_argument("--budget", type=int, default=840)
ap.add_argument("--width", type=int, default=1600)
a = ap.parse_args()

doc = pymupdf.open(pdf_path(a.book))
n = doc.page_count
lo, hi = 1, n
if a.range:
    p = a.range.split("-")
    lo, hi = int(p[0]), int(p[-1])
out_dir = os.path.join(ROOT, "work", "ocr", a.book)
os.makedirs(out_dir, exist_ok=True)
todo = [i for i in range(lo, hi + 1) if not os.path.exists(os.path.join(out_dir, f"p{i:04d}.json"))]
if not todo:
    print(f"[ocr] {a.book} {lo}-{hi} 已全部完成")
    sys.exit(0)

from paddleocr import PaddleOCR  # noqa: E402

M = {"v5m": ("PP-OCRv5_mobile_det", "PP-OCRv5_mobile_rec"), "v6m": ("PP-OCRv6_medium_det", "PP-OCRv6_medium_rec")}[a.model]
ocr = PaddleOCR(text_detection_model_name=M[0], text_recognition_model_name=M[1], use_doc_orientation_classify=False,
                use_doc_unwarping=False, use_textline_orientation=False, cpu_threads=2, enable_mkldnn=False)
t0 = time.time()
done = 0
for i in todo:
    if time.time() - t0 > a.budget:
        break
    pg = doc[i - 1]
    z = a.width / pg.rect.width
    pix = pg.get_pixmap(matrix=pymupdf.Matrix(z, z))
    img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3][:, :, ::-1].copy()
    res = ocr.predict(img)[0]
    lines = []
    for poly, txt, sc in zip(res["rec_polys"], res["rec_texts"], res["rec_scores"]):
        xs, ys = [int(p[0]) for p in poly], [int(p[1]) for p in poly]
        lines.append([min(xs), min(ys), max(xs), max(ys), txt, round(float(sc), 3)])
    tmp = os.path.join(out_dir, f"p{i:04d}.json.part")
    json.dump({"w": pix.width, "h": pix.height, "lines": lines}, open(tmp, "w", encoding="utf-8"), ensure_ascii=False)
    os.replace(tmp, tmp[:-5])
    done += 1
left = len(todo) - done
print(f"[ocr] {a.book} 本次 {done} 页，用时 {time.time() - t0:.0f}s，平均 {(time.time() - t0) / max(done, 1):.1f}s/页，剩 {left} 页")
