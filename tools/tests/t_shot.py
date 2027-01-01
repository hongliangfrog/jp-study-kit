"""整页截图（看排版用）：tools/.venv/bin/python tools/tests/t_shot.py desktop '#/gk/d/17' '#/gk/map/4' ...
输出 docs/shots/full-{视口}-{序号}.png；页面报错会打印出来。"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from playwright.sync_api import sync_playwright  # noqa: E402
from t_site import BASE, ROOT, VPS  # noqa: E402


def main():
    vp, hashes = sys.argv[1], sys.argv[2:]
    w, h, dpr = VPS[vp]
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome", headless=True, args=["--allow-file-access-from-files"])
        pg = br.new_page(viewport={"width": w, "height": h}, device_scale_factor=1, locale="zh-CN")
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
        pg.goto(BASE + "#/")
        pg.wait_for_timeout(600)
        for i, hsh in enumerate(hashes):
            errs.clear()
            pg.evaluate(f"location.hash = {hsh!r}")
            pg.wait_for_timeout(1800)
            out = os.path.join(ROOT, "docs", "shots", f"full-{vp}-{i}.png")
            pg.screenshot(path=out, full_page=True)
            print(hsh, "→", os.path.relpath(out, ROOT), "高", pg.evaluate("document.body.scrollHeight"), "错误：" + " | ".join(errs) if errs else "")
        br.close()


if __name__ == "__main__":
    main()
