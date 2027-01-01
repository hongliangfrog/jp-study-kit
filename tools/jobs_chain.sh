#!/bin/bash
# 依次：标日初上课文 → 语法汇总 → 各书课文朗读与音高曲线（语音锁排队）
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
$PY tools/build_lessons.py bj1
$PY tools/build_grammar.py
for b in c8n c9 g1 g2 bj1; do
  flock /tmp/ai_learn_tts.lock $PY tools/tts.py lessons-$b
  nice $PY tools/f0.py lessons-$b
done
flock /tmp/ai_learn_tts.lock $PY tools/tts.py grammar
$PY tools/build_manifest.py
echo "[chain] 完成 $(date +%T)"
