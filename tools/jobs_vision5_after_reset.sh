#!/bin/bash
# 大模型额度用完（HTTP 429 token-plan 1-month quota，2026-11-07 16:00 UTC 重置）期间等着；
# 每 15 分钟用一个 5 token 的请求试探，通了就跑 jobs_vision5.sh（标日中级上下、高级上下的课文页转写，做过的页跳过）。
# 启动：nohup bash tools/jobs_vision5_after_reset.sh >> work/logs/vision-5-wait.log 2>&1 &
cd "$(dirname "$0")/.." || exit 1
PY=tools/.venv/bin/python
while true; do
  if $PY - <<'EOF'
import sys
sys.path.insert(0, "tools")
from llm import ask
try:
    ask("hi", model="qwen3.8-max", max_tokens=5, retries=1)
except Exception as e:
    sys.exit(1)
EOF
  then
    echo "[wait] $(date +%T) 额度恢复，开始转写"
    exec bash tools/jobs_vision5.sh
  fi
  echo "[wait] $(date +%T) 额度还没恢复"
  sleep 900
done
