#!/bin/bash
# 第三批视觉转写（接着第二批）：标日初级上（续）→ 有文字层但排版复杂的高考/基础资料（转写后和文字层核对）→ 高考语法两本 → 三扣作文 → 标日初级下
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
$PY tools/vision.py bj1 1-418 --kind lesson
for b in gk-tk gk-xzw gk-dzw jc1 jc2 gk-jy; do $PY tools/vision.py $b 1-60 --kind plain; done
$PY tools/vision.py gk-yf2 1-257 --kind plain
$PY tools/vision.py gk-yf1 1-186 --kind plain
$PY tools/vision.py gk-zw3 1-246 --kind plain
$PY tools/vision.py bj2 1-420 --kind lesson
echo "[jobs] 第三批完成 $(date +%T)"
