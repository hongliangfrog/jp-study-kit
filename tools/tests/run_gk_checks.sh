#!/bin/bash
# 高考语法讲解的一次性检查（合成一次 heavy.sh 调用，少排一次队）：gk 路由 × 三种宽度、搜索、复习、数据检查。
cd "$(dirname "$0")/../.." || exit 1
PY=tools/.venv/bin/python
rc=0
$PY tools/tests/t_site.py --vp phone,tablet,desktop --only gk --wait 1200 || rc=1
$PY tools/tests/t_site.py --vp desktop --only search-gk --wait 2500 || rc=1
$PY tools/tests/t_site.py --vp desktop --only exam --wait 900 || rc=1
$PY tools/tests/t_site.py --vp desktop --only gram --wait 900 || rc=1
$PY tools/tests/t_site.py --vp desktop --only review --wait 900 || rc=1
$PY tools/tests/t_site.py --vp desktop --only shelf --wait 900 || rc=1
$PY tools/tests/t_data.py || rc=1
$PY tools/tests/t_store.py || rc=1
echo "[gk-checks] 结束 rc=$rc $(date +%T)"
exit $rc
