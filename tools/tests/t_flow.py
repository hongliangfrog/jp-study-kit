"""交互流程测试：模拟学生真的点一遍（假名详情、单词练习作答、变形题输入、角色扮演、3D 考考我、复习、我的），检查无脚本错误并截图。
用法：tools/heavy.sh tools/.venv/bin/python tools/tests/t_flow.py [phone|desktop]
"""
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
URL = "file://" + os.path.join(ROOT, "site", "index.html")
vp = sys.argv[1] if len(sys.argv) > 1 else "desktop"
W, H = (390, 844) if vp == "phone" else (1366, 860)
SH = os.path.join(ROOT, "docs", "shots")
bad = []
with sync_playwright() as p:
    br = p.chromium.launch(channel="chrome", headless=True, args=["--use-gl=angle", "--use-angle=swiftshader", "--autoplay-policy=no-user-gesture-required"])
    pg = br.new_page(viewport={"width": W, "height": H})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))

    def step(name, fn, wait=900):
        errs.clear()
        try:
            fn()
            pg.wait_for_timeout(wait)
        except Exception as e:  # noqa: BLE001
            errs.append("操作失败：" + str(e)[:160])
        pg.screenshot(path=os.path.join(SH, f"flow-{vp}-{name}.png"))
        print(("✗ " if errs else "✓ ") + name, errs[:2])
        if errs:
            bad.append(name)

    pg.goto(URL + "#/")
    pg.wait_for_timeout(800)
    step("kana-sheet", lambda: (pg.evaluate("location.hash='#/kana'"), pg.wait_for_timeout(500), pg.click("#kgrid [data-k='あ']")), 2500)
    step("words-answer", lambda: (pg.evaluate("J.closeSheet(); location.hash='#/words/c8n/1/quiz?d=r'"), pg.wait_for_timeout(900), pg.click(".opt >> nth=0")))
    step("words-next", lambda: pg.click("#q-next"))
    step("conj-input", lambda: (pg.evaluate("location.hash='#/conj/drill?f=te'"), pg.wait_for_timeout(900), pg.fill("#q-in", "kaite"), pg.press("#q-in", "Enter")))
    step("lesson-role", lambda: (pg.evaluate("location.hash='#/lesson/c8n/1?t=role'"), pg.wait_for_timeout(1200), pg.click(".role-pick >> nth=0")), 2500)
    step("lesson-ex-particle", lambda: (pg.evaluate("location.hash='#/lesson/c8n/1?t=ex'"), pg.wait_for_timeout(1200), pg.click("#exp")))
    step("lesson-ex-order", lambda: (pg.evaluate("location.hash='#/lesson/c8n/2?t=ex'"), pg.wait_for_timeout(1200), pg.click("#exo"), pg.wait_for_timeout(300), pg.click("[data-k] >> nth=0")))
    step("gram-jr", lambda: (pg.evaluate("location.hash='#/grammar/t/jr'"), pg.wait_for_timeout(800), pg.click("#jr-mode [data-m='r']"), pg.click(".jr-p >> nth=0")))
    step("3d-kosoado-quiz", lambda: (pg.evaluate("location.hash='#/3d/kosoado'"), pg.wait_for_timeout(3000), pg.click("#ks-mode [data-m='quiz']")), 2000)
    step("3d-shrine-step", lambda: (pg.evaluate("location.hash='#/3d/shrine'"), pg.wait_for_timeout(3000), pg.click("#sh-next"), pg.wait_for_timeout(600), pg.click("#sh-next"), pg.wait_for_timeout(600), pg.click("#sh-next")), 2000)
    step("exam-tk-q", lambda: (pg.evaluate("location.hash='#/exam/tk/q'"), pg.wait_for_timeout(1500), pg.fill("#q-in", "x"), pg.press("#q-in", "Enter")))
    step("review", lambda: pg.evaluate("location.hash='#/review'"))
    step("review-go", lambda: (pg.evaluate("location.hash='#/review?go=1'"), pg.wait_for_timeout(1200)))
    step("me", lambda: pg.evaluate("location.hash='#/me'"))
    step("write-pad", lambda: (pg.evaluate("location.hash='#/write/pad'"), pg.wait_for_timeout(800), pg.fill("#w-ta", "\u3000私の一番の思い出は、中学二年生の時の文化祭です。"), pg.dispatch_event("#w-ta", "input")))
    step("ai-panel", lambda: pg.click("#ai-fab"))
    br.close()
print("出错", bad)
sys.exit(len(bad))
