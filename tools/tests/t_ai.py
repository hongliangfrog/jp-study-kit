"""AI 助教测试：服务开着时——网页能连上、老师模式能回答、伙伴模式用日语回答、语音合成和日语语音识别能用；
服务关着时——面板显示「怎么启动」的说明，页面没有脚本错误。
用法：tools/heavy.sh tools/.venv/bin/python tools/tests/t_ai.py on|off
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = "file://" + os.path.join(ROOT, "site", "index.html")
mode = sys.argv[1] if len(sys.argv) > 1 else "on"
ok = True


def check(c, m):
    global ok
    print(("✓ " if c else "✗ ") + m)
    ok = ok and c


with sync_playwright() as p:
    br = p.chromium.launch(channel="chrome", headless=True)
    pg = br.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL + "#/lesson/c8n/1")
    pg.wait_for_timeout(2500)
    online = pg.evaluate("J.ai.online")
    check(online == (mode == "on"), f"连接状态 online={online}")
    pg.click("#ai-fab")
    pg.wait_for_timeout(400)
    if mode == "on":
        pg.evaluate("J.ai.open('teacher')")
        pg.fill("#ai-in", "这一课的会话里「Vて」是什么意思？请用一句话回答。")
        pg.click("#ai-send")
        pg.wait_for_function("J.ai.msgs.teacher.length >= 2", timeout=90000)
        a = pg.evaluate("J.ai.msgs.teacher[1].content")
        check(len(a) > 5, "老师回答：" + a[:80].replace("\n", " "))
        pg.evaluate("J.ai.open('buddy')")
        pg.fill("#ai-in", "こんにちは！私は中学生です。")
        pg.click("#ai-send")
        pg.wait_for_function("J.ai.msgs.buddy.length >= 2", timeout=90000)
        b = pg.evaluate("J.ai.msgs.buddy[1].content")
        check(any("\u3040" <= c <= "\u30ff" for c in b), "伙伴用日语回答：" + b[:80].replace("\n", " "))
        u = pg.evaluate("J.ai.tts('こんにちは', 'N').then(u => !!u)")
        check(u, "本机语音合成")
        txt = pg.evaluate("""fetch(JP_API + '/api/tts', {method:'POST', headers:{'Content-Type':'application/json','X-JP-Token':JP_TOKEN}, body: JSON.stringify({text:'毎日学校へ行きます。', v:'K'})}).then(r => r.blob()).then(b => J.ai.asr(b, 'ja'))""")
        check("学校" in txt, "日语语音识别：" + txt)
    else:
        t = pg.inner_text("#ai-msgs")
        check("启动AI助教" in t, "没开服务时显示启动说明")
    check(not errs, f"无脚本错误 {errs[:2]}")
    br.close()
sys.exit(0 if ok else 1)
