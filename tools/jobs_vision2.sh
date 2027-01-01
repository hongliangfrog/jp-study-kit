#!/bin/bash
# 第二批视觉转写：等第一批跑完再开始（全站同时最多 2 个大模型请求）。
# 标日初级上下（课文、会话、生词表、语法解说、练习）→ 高考语法两本（语法点 + 历年真题 + 答案）→ 三扣作文。
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
until grep -q "第一批完成" work/logs/vision-1.log 2>/dev/null; do sleep 60; done
$PY tools/vision.py g1 10-70 --kind lesson
$PY tools/vision.py g2 10-70 --kind lesson
$PY tools/vision.py bj1 1-418 --kind lesson
$PY tools/vision.py bj2 1-420 --kind lesson
$PY tools/vision.py gk-yf2 1-257 --kind plain
$PY tools/vision.py gk-yf1 1-186 --kind plain
$PY tools/vision.py gk-zw3 1-246 --kind plain
echo "[jobs] 第二批完成 $(date +%T)"
