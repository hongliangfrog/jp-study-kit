"""数字·时间·日期·量词听力练习的朗读任务：用网页同一个规则表（site/js/numbers.js）生成全部读法，按假名合成（读音和答案保证一致）。
输出：work/tts/numbers.json；site/data/numbers-items.js（J.NUMITEMS：题库）
"""
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402

JS = r"""
const N = require(process.argv[1]); const out = [];
const NUMS = [7, 14, 23, 38, 46, 59, 61, 77, 85, 99, 100, 108, 150, 236, 300, 348, 600, 680, 800, 870, 999, 1000, 1500, 2800, 3000, 3600, 5400, 6000, 8000, 8800, 9100, 10000, 12000, 15800, 23400, 36000, 50000, 68000, 100000, 120000];
for (const n of NUMS) out.push(['num', String(n), N.num(n), n.toLocaleString('en-US')]);
for (let h = 1; h <= 12; h++) for (const m of [0, 1, 3, 5, 6, 8, 10, 15, 20, 30, 40, 45, 50]) out.push(['time', `${h}:${String(m).padStart(2, '0')}`, N.time(h, m), `${h}時${m ? m + '分' : ''}`]);
for (let d = 1; d <= 31; d++) out.push(['date', String(d), N.date(d), d + '日']);
for (let m = 1; m <= 12; m++) out.push(['month', String(m), N.month(m), m + '月']);
N.WEEK.forEach((w, i) => out.push(['week', String(i), w, N.WEEKJ[i]]));
for (let n = 1; n <= 10; n++) out.push(['people', String(n), N.people(n), n + '人']);
for (const c of Object.keys(N.COUNTERS)) for (let n = 1; n <= 10; n++) out.push(['ctr:' + c, String(n), N.counter(c, n), (c === 'つ' ? ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'][n - 1] : n) + c]);
process.stdout.write(JSON.stringify(out));
"""
items = json.loads(subprocess.run(["node", "-e", JS, os.path.join(ROOT, "site", "js", "numbers.js")], capture_output=True, text=True, check=True).stdout)
open(os.path.join(ROOT, "site", "data", "numbers-items.js"), "w", encoding="utf-8").write("J.NUMITEMS = " + json.dumps(items, ensure_ascii=False, separators=(",", ":")) + ";\n")
json.dump([[x[2], v] for x in items for v in ("N", "K")], open(os.path.join(ROOT, "work", "tts", "numbers.json"), "w", encoding="utf-8"), ensure_ascii=False)
print("题目", len(items))
