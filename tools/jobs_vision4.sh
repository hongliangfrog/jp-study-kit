#!/bin/bash
# 第四批视觉转写：标日中级上下、高级上下（给原书复刻加「本页文字」和全书搜索）。完成后重建这四本书的复刻网页和数据清单。
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
$PY tools/vision.py bj3 1-461 --kind plain
$PY tools/vision.py bj4 1-474 --kind plain
$PY tools/vision.py bj5 1-319 --kind plain
$PY tools/vision.py bj6 1-342 --kind plain
$PY tools/build_books.py bj3 bj4 bj5 bj6
$PY tools/build_manifest.py
echo "[jobs] 第四批完成 $(date +%T)"
