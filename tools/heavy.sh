#!/bin/bash
# 重任务统一入口：整台机器同一时间只跑一个重任务（与 ai_learn 共用同一把锁），并限制内存/CPU。
# 用法：tools/heavy.sh 命令 参数...   可调 MEM（MB，默认 1500）、CPU（%，默认 200）
HERE="$(cd "$(dirname "$0")" && pwd)"
exec flock /tmp/ai_learn_heavy.lock env MEM=${MEM:-1500} CPU=${CPU:-200} "$HERE/safe.sh" "$@"
