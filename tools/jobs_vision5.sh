#!/bin/bash
# 标日中级上下、高级上下的课文页视觉转写（lesson 模式）。bj3 前 41 页已有 plain 模式转写，build_lessons 也能读，不重做。
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
$PY tools/vision.py bj3 42-461 --kind lesson
$PY tools/vision.py bj4 1-474 --kind lesson
$PY tools/vision.py bj5 1-319 --kind lesson
$PY tools/vision.py bj6 1-342 --kind lesson
echo "[jobs] 第五批完成 $(date +%T)"
