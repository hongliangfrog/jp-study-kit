#!/bin/bash
# 第一批视觉转写（联网、几乎不占 CPU）：初中两本的书末词汇表、语法项目、全部课文页。按顺序跑，同时最多 2 个请求。
# 用法：nohup tools/jobs_vision.sh > work/logs/vision-1.log 2>&1 &
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
$PY tools/vision.py c9v 1-29 --kind vocab
$PY tools/vision.py c9v 30-37 --kind grammar
$PY tools/vision.py c8n 217-249 --kind vocab
$PY tools/vision.py c8n 250-258 --kind grammar
$PY tools/vision.py c8n 8-216 --kind lesson
$PY tools/vision.py c9 4-213 --kind lesson
echo "[jobs] 第一批完成 $(date +%T)"
