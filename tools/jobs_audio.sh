#!/bin/bash
# 课文朗读：等课文数据生成后，按书合成朗读（语音锁排队），再算音高曲线（跟读对比用）。
# 用法：nohup tools/jobs_audio.sh 书号... > work/logs/audio-xxx.log 2>&1 &
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
for b in "$@"; do
  for i in $(seq 1 120); do [ -f work/tts/lessons-$b.json ] && [ site/data/lessons-$b.js -nt work/tts/lessons-$b.json -o ! -f site/data/lessons-$b.js ] || break; sleep 30; done
  until [ -f work/tts/lessons-$b.json ]; do sleep 30; done
  flock /tmp/ai_learn_tts.lock $PY tools/tts.py lessons-$b
  nice $PY tools/f0.py lessons-$b
done
echo "[jobs] 朗读完成 $(date +%T)"
