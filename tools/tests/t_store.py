"""存储测试：所有学习记录都以 ja- 开头；导出 → 清空 → 导入 能完整还原；不碰别的网站的存储；做一道题会写入记录。
用法：tools/heavy.sh tools/.venv/bin/python tools/tests/t_store.py
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = "file://" + os.path.join(ROOT, "site", "index.html")
ok = True


def check(cond, msg):
    global ok
    print(("✓ " if cond else "✗ ") + msg)
    ok = ok and cond


with sync_playwright() as p:
    br = p.chromium.launch(channel="chrome", headless=True)
    pg = br.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL + "#/kana/q/read")
    pg.wait_for_timeout(800)
    pg.evaluate("localStorage.setItem('other-site', 'keep')")
    pg.click(".opt >> nth=0")
    pg.wait_for_timeout(300)
    n_log = pg.evaluate("J.store.get('log', []).length")
    check(n_log >= 1, f"答一道题写入学习记录（{n_log} 条）")
    check(pg.evaluate("Object.keys(J.store.get('srs', {})).length") >= 1, "答题后生成复习卡片")
    pg.evaluate("J.set('furi', 'hover'); J.store.set('plan', {min: 30}); J.store.set('notes', [{t: 1, x: 'テスト'}])")
    keys = pg.evaluate("J.store.keys()")
    check(all(k.startswith("ja-") for k in keys) and len(keys) >= 4, f"所有记录都以 ja- 开头：{keys}")
    dump = pg.evaluate("J.store.dump()")
    check(set(dump["data"]) == set(keys) and "other-site" not in dump["data"], "导出包含全部 ja- 记录，不含别的网站")
    n = pg.evaluate("J.store.clear()")
    check(n == len(keys) and pg.evaluate("J.store.keys().length") == 0, f"清空删掉 {n} 项")
    check(pg.evaluate("localStorage.getItem('other-site')") == "keep", "清空不碰别的网站的存储")
    m = pg.evaluate("d => J.store.load(d)", dump)
    check(m == len(keys) and pg.evaluate("J.store.get('notes', [])[0].x") == "テスト", f"导入还原 {m} 项，内容一致")
    try:
        pg.evaluate("J.store.load({app: 'x', data: {}})")
        check(False, "拒绝不是本站的备份文件")
    except Exception:
        check(True, "拒绝不是本站的备份文件")
    check(not errs, f"无脚本错误 {errs[:2]}")
    br.close()
sys.exit(0 if ok else 1)
