"""全站页面测试：无界面 Chrome 打开每个路由，统计 pageerror / console error，按需截图。
用法：tools/heavy.sh tools/.venv/bin/python tools/tests/t_site.py [--shots] [--only 前缀] [--vp phone,tablet,desktop]
输出：docs/shots/{视口}-{名字}.png；终端打印每个路由的错误。退出码 = 出错路由数
"""
import argparse
import os
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BASE = "file://" + os.path.join(ROOT, "site", "index.html")
VPS = {"phone": (390, 844, 3), "tablet": (820, 1180, 2), "desktop": (1366, 860, 1)}
ROUTES = [
    ("home", "#/"), ("learn", "#/learn"), ("kana", "#/kana"), ("kana-kata", "#/kana?s=daku&k=1"), ("kana-yoon", "#/kana?s=yoon"),
    ("kana-q-listen", "#/kana/q/listen"), ("kana-q-read", "#/kana/q/read"), ("kana-q-similar", "#/kana/q/similar"), ("kana-trace", "#/kana/q/trace"),
    ("words", "#/words"), ("words-c8n", "#/words/c8n"), ("words-c8n-1", "#/words/c8n/1"), ("words-study", "#/words/c8n/1/study"),
    ("words-quiz", "#/words/c8n/1/quiz?d=mix"), ("words-bj1", "#/words/bj1/1"), ("words-g1", "#/words/g1/1"), ("words-dc1", "#/words/dc1/1"),
    ("sound", "#/sound"), ("kanji", "#/kanji"), ("grammar", "#/grammar"), ("conj", "#/conj"), ("books", "#/books"), ("read", "#/read"), ("write", "#/write"),
    ("exam", "#/exam"), ("3d", "#/3d"), ("review", "#/review"), ("me", "#/me"), ("shelf", "#/shelf"), ("search", "#/search"), ("about", "#/about"),
]
ROUTES += [
    ("books-c8n", "#/books/c8n"), ("books-bj1", "#/books/bj1"), ("lesson-c8n-1", "#/lesson/c8n/1"), ("lesson-play", "#/lesson/c8n/1?t=play"), ("lesson-role", "#/lesson/c8n/1?t=role"),
    ("lesson-shadow", "#/lesson/c8n/1?t=shadow"), ("lesson-dict", "#/lesson/c8n/1?t=dict"), ("lesson-words", "#/lesson/c8n/1?t=words"), ("lesson-gram", "#/lesson/c8n/1?t=gram"), ("lesson-ex", "#/lesson/c8n/1?t=ex"),
    ("lesson-c9-5", "#/lesson/c9/5"), ("lesson-g1-1", "#/lesson/g1/1"), ("lesson-g2-6", "#/lesson/g2/6?t=gram"), ("lesson-bj1-5", "#/lesson/bj1/5?t=gram"), ("lesson-bj2-30", "#/lesson/bj2/30"),
    ("words-bj4", "#/words/bj4/20"), ("words-dc2", "#/words/dc2"), ("conj-v", "#/conj/v/書く/かく/v1"), ("conj-drill", "#/conj/drill?f=te"), ("conj-cls", "#/conj/drill?t=cls"), ("conj-adj", "#/conj/adj"), ("conj-adjq", "#/conj/adj?go=1"),
    ("kanji-rules", "#/kanji/rules"), ("kanji-forms", "#/kanji/forms"), ("kanji-ff", "#/kanji/ff"), ("kanji-list", "#/kanji/list"), ("kanji-c", "#/kanji/c/学"), ("kanji-q", "#/kanji/q/rules"), ("kanji-qf", "#/kanji/q/forms"),
    ("sound-mora", "#/sound/mora"), ("sound-long", "#/sound/long"), ("sound-pitch", "#/sound/pitch"), ("sound-q", "#/sound/q/voicing"), ("sound-shadow", "#/sound/shadow"),
    ("gram-c8n", "#/grammar?b=c8n"), ("gram-p", "#/grammar/p/g%3Ac8n%3A1%3A1"), ("gram-table", "#/grammar/table/c9"), ("gram-wa", "#/grammar/t/wa"), ("gram-jr", "#/grammar/t/jr"), ("gram-jita", "#/grammar/t/jita"),
    ("gram-keigo", "#/grammar/t/keigo"), ("gram-notes", "#/grammar/t/notes"), ("gram-q-jr", "#/grammar/q/jr"), ("gram-q-keigo", "#/grammar/q/keigo"),
    ("read-1", "#/read/L2%3A%E6%9A%91%E5%81%87%E7%9A%84%E5%9B%9E%E5%BF%86"), ("write-xzw", "#/write/xzw"), ("write-dzw", "#/write/dzw"), ("write-zw3", "#/write/zw3"), ("write-pad", "#/write/pad"),
    ("exam-tk", "#/exam/tk"), ("exam-tkq", "#/exam/tk/q"), ("exam-num", "#/exam/num"), ("exam-numq", "#/exam/num/q?k=ctr"), ("exam-jy", "#/exam/jy"), ("exam-real", "#/exam/real"), ("exam-realq", "#/exam/real?go=1"),
    ("3d-kosoado", "#/3d/kosoado"), ("3d-counters", "#/3d/counters"), ("3d-shrine", "#/3d/shrine"), ("3d-shrine-q", "#/3d/shrine/q"), ("search-q", "#/search?q=学校"), ("review-go", "#/review?go=1"),
]
ROUTES += [  # 高考语法讲解（gk.js）
    ("gk", "#/gk"), ("gk-d1", "#/gk/d/1"), ("gk-d17", "#/gk/d/17"), ("gk-d30", "#/gk/d/30"), ("gk-map4", "#/gk/map/4"), ("gk-map45", "#/gk/map/45"),
    ("gk-pat1", "#/gk/pat/1"), ("gk-table", "#/gk/table"), ("gk-q", "#/gk/q?s=d15"), ("gk-qall", "#/gk/q?s=all"), ("search-gk", "#/search?q=わけ"),
]
EXTRA = os.environ.get("ROUTES_EXTRA", "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", action="store_true")
    ap.add_argument("--only", default="")
    ap.add_argument("--vp", default="desktop")
    ap.add_argument("--wait", type=int, default=700)
    a = ap.parse_args()
    routes = [r for r in ROUTES if r[0].startswith(a.only)] if a.only else ROUTES
    for x in EXTRA.split(";"):
        if "=" in x:
            n, h = x.split("=", 1)
            routes.append((n, h))
    os.makedirs(os.path.join(ROOT, "docs", "shots"), exist_ok=True)
    bad = 0
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome", headless=True, args=["--allow-file-access-from-files", "--use-gl=angle", "--use-angle=swiftshader", "--autoplay-policy=no-user-gesture-required"])
        for vp in a.vp.split(","):
            w, h, dpr = VPS[vp]
            ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=1 if not a.shots else min(dpr, 2), locale="zh-CN")
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
            pg.on("console", lambda m: errs.append("console: " + m.text[:300]) if m.type == "error" and "127.0.0.1:8766" not in m.text and "ERR_CONNECTION_REFUSED" not in m.text else None)
            pg.goto(BASE + "#/")
            pg.wait_for_timeout(600)
            for name, hsh in routes:
                errs.clear()
                pg.evaluate(f"location.hash = {hsh!r}")
                pg.wait_for_timeout(a.wait)
                txt = pg.evaluate("document.querySelector('main') ? document.querySelector('main').innerText.slice(0, 80) : ''")
                broken = "出了点问题" in txt or "没有找到这一页" in txt
                if errs or broken:
                    bad += 1
                    print(f"✗ [{vp}] {name} {hsh}: {' | '.join(errs[:3]) or txt}")
                else:
                    print(f"✓ [{vp}] {name}")
                if a.shots:
                    pg.screenshot(path=os.path.join(ROOT, "docs", "shots", f"{vp}-{name}.png"), full_page=False)
            ctx.close()
        br.close()
    print(f"出错路由 {bad}")
    sys.exit(min(bad, 100))


if __name__ == "__main__":
    t0 = time.time()
    main()
