#!/bin/bash
# 课本复刻渲染：每段最多 14 分钟、段间放开重任务锁歇 60 秒，直到全部渲染完。
# 用法：nohup tools/jobs_render.sh > work/logs/render.log 2>&1 &
cd "$(dirname "$0")/.." || exit 1
for i in $(seq 1 60); do
  out=$(MEM=1200 CPU=150 tools/heavy.sh tools/.venv/bin/python tools/render_pages.py --budget 840 2>&1 | grep -v -i deprecat)
  echo "$(date +%T) $out"
  echo "$out" | grep -q ALL_DONE && break
  sleep 60
done
echo "[jobs] 渲染结束 $(date +%T)"
