#!/bin/bash
# 交付前的最后一轮：课文 → 语法 → 书目 → 复刻 → 朗读（只补缺的）→ 音高曲线 → 数据清单 → 字体子集
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
for b in c8n c9 g1 g2 bj1 bj2; do $PY tools/build_lessons.py $b; done
$PY tools/build_grammar.py
$PY tools/build_catalog.py
$PY tools/build_books.py c8n c9 c9v g1 g2 bj1 bj2 gk-jy gk-xzw gk-dzw gk-tk gk-zw3 gk-yf1 gk-yf2 jc1 jc2
for b in c8n c9 g1 g2 bj1 bj2; do flock /tmp/ai_learn_tts.lock $PY tools/tts.py lessons-$b; nice $PY tools/f0.py lessons-$b; done
flock /tmp/ai_learn_tts.lock $PY tools/tts.py grammar reading
$PY tools/build_manifest.py
MEM=700 CPU=150 tools/heavy.sh $PY tools/fonts.py
echo "[final] 完成 $(date +%T)"
