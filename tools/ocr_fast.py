"""扫描版 PDF 文字识别（RapidOCR 3 + PP-OCRv5 ONNX，中日文混排，比 Paddle 推理快）。按页存 JSON，可断点续跑。
用法：tools/.venv/bin/python tools/ocr_fast.py 书号 [起-止] [--budget 秒] [--width 像素]
输出：work/ocr/{书号}/p0001.json = {"w":图宽,"h":图高,"lines":[[x0,y0,x1,y1,文字,置信度],...]}
重任务：用 tools/heavy.sh 包起来；--budget 到时自动停（默认 840 秒），下次接着做。
"""
import argparse
import json
import os
import sys
import time

os.environ.setdefault("OMP_NUM_THREADS", "2")
import numpy as np  # noqa: E402
import pymupdf  # noqa: E402

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT, pdf_path  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("book")
ap.add_argument("range", nargs="?", default="")
ap.add_argument("--budget", type=int, default=840)
ap.add_argument("--width", type=int, default=1500)
ap.add_argument("--threads", type=int, default=2)
ap.add_argument("--pages", default="", help="逗号分隔的页码列表（优先于 range）")
a = ap.parse_args()

doc = pymupdf.open(pdf_path(a.book))
n = doc.page_count
if a.pages:
    pages = [int(x) for x in a.pages.split(",") if x]
else:
    lo, hi = 1, n
    if a.range:
        p = a.range.split("-")
        lo, hi = int(p[0]), min(n, int(p[-1]))
    pages = list(range(lo, hi + 1))
out_dir = os.path.join(ROOT, "work", "ocr", a.book)
os.makedirs(out_dir, exist_ok=True)
todo = [i for i in pages if not os.path.exists(os.path.join(out_dir, f"p{i:04d}.json"))]
if not todo:
    print(f"[ocr] {a.book} 已全部完成")
    sys.exit(0)

from rapidocr import EngineType, LangDet, LangRec, ModelType, OCRVersion, RapidOCR  # noqa: E402

eng = RapidOCR(params={
    "Global.use_cls": False, "Global.log_level": "error",
    "Det.engine_type": EngineType.ONNXRUNTIME, "Det.lang_type": LangDet.CH, "Det.model_type": ModelType.MOBILE, "Det.ocr_version": OCRVersion.PPOCRV5,
    "Rec.engine_type": EngineType.ONNXRUNTIME, "Rec.lang_type": LangRec.CH, "Rec.model_type": ModelType.MOBILE, "Rec.ocr_version": OCRVersion.PPOCRV5,
    "EngineConfig.onnxruntime.intra_op_num_threads": a.threads, "EngineConfig.onnxruntime.inter_op_num_threads": 1,
})
t0 = time.time()
done = 0
for i in todo:
    if time.time() - t0 > a.budget:
        break
    pg = doc[i - 1]
    z = a.width / pg.rect.width
    pix = pg.get_pixmap(matrix=pymupdf.Matrix(z, z))
    img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)[:, :, :3][:, :, ::-1].copy()
    r = eng(img)
    lines = []
    if r.boxes is not None:
        for poly, txt, sc in zip(r.boxes, r.txts, r.scores):
            xs, ys = [int(p[0]) for p in poly], [int(p[1]) for p in poly]
            lines.append([min(xs), min(ys), max(xs), max(ys), txt, round(float(sc), 3)])
    tmp = os.path.join(out_dir, f"p{i:04d}.json.part")
    json.dump({"w": pix.width, "h": pix.height, "lines": lines}, open(tmp, "w", encoding="utf-8"), ensure_ascii=False)
    os.replace(tmp, tmp[:-5])
    done += 1
print(f"[ocr] {a.book} 本次 {done} 页，用时 {time.time() - t0:.0f}s，平均 {(time.time() - t0) / max(done, 1):.1f}s/页，剩 {len(todo) - done} 页", flush=True)
