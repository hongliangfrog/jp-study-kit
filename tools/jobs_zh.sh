#!/bin/bash
# 补译文：等最后一轮跑完，再重建一次课文（译文缓存里没有的逐句补翻），最后更新数据清单。朗读不受影响（日文句子没变）。
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
until grep -q "\[final\] 完成" work/logs/final.log 2>/dev/null; do sleep 30; done
for b in c8n c9 g2 bj1 bj2; do $PY tools/build_lessons.py $b; done
$PY tools/build_manifest.py
echo "[zh] 完成 $(date +%T)"
