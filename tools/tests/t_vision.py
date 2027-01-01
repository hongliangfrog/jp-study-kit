"""视觉转写的准确性核对：
- 有文字层的书（高中必修）：每页把转写去掉注音后，和 PDF 文字层（去掉注音小字）逐字比对；
- 扫描书：和 RapidOCR 的识别结果比对（OCR 也会错，所以两者一致才说明可靠；不一致的页列出来人工看）。
指标：只比日文假名和汉字（去掉空白标点、中文说明），用 difflib 的相似度；同时统计「转写里有、原文里找不到」的 8 字片段数（疑似编造）。
用法：tools/.venv/bin/python tools/tests/t_vision.py 书号 [页码…]     结果写 work/audit/vision-{书号}.json
"""
import difflib
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RUBY = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")
KEEP = re.compile(r"[\u3040-\u30ff\u3400-\u9fff々ー]")


def norm(s):
    return "".join(KEEP.findall(RUBY.sub(r"\1", s)))


def vision_text(bid, p):
    """返回块列表（每块单独比，避免阅读顺序不同带来的假差异）"""
    f = os.path.join(ROOT, "work", "vision", bid, "v1", f"p{p:04d}.json")
    if not os.path.exists(f):
        return None
    d = json.load(open(f, encoding="utf-8"))["data"]
    parts = []
    for b in d.get("blocks", []) or []:
        if b.get("t") != "img":
            parts += [str(b.get(k, "")) for k in ("sp", "x", "kanji", "kana", "zh")]
    for r in d.get("rows", []) or []:
        parts += [str(v) for v in r.values()]
    return [x for x in parts if x]


def ref_text(bid, p):
    sp = os.path.join(ROOT, "work", "text", f"{bid}.spans.json")
    if os.path.exists(sp):
        spans = [s for s in json.load(open(sp, encoding="utf-8")) if s[0] == p]
        if spans:
            main = sorted(s[5] for s in spans)[len(spans) * 3 // 4]  # 上四分位：注音小字很多时中位数会落在注音上
            return "".join(s[6] for s in spans if s[5] >= main * 0.72)  # 去掉注音小字
    f = os.path.join(ROOT, "work", "ocr", bid, f"p{p:04d}.json")
    if os.path.exists(f):
        return "".join(l[4] for l in json.load(open(f, encoding="utf-8"))["lines"])
    return None


def main():
    bid = sys.argv[1]
    pages = [int(x) for x in sys.argv[2:]] or sorted(int(os.path.basename(f)[1:5]) for f in glob.glob(os.path.join(ROOT, "work", "vision", bid, "v1", "p*.json")))
    res = []
    for p in pages:
        v, r = vision_text(bid, p), ref_text(bid, p)
        if v is None or r is None:
            continue
        b = norm(r)
        if len(b) < 20:
            continue
        N = 6
        grams_v = [g for blk in v for x in [norm(blk)] for g in (x[i:i + N] for i in range(0, max(1, len(x) - N + 1), 3)) if len(g) == N]
        grams_r = [b[i:i + N] for i in range(0, len(b) - N + 1, 3)]
        vt = "\u0000".join(norm(blk) for blk in v)
        prec = sum(g in b for g in grams_v) / max(1, len(grams_v))   # 转写里的片段在原文中找得到的比例（低=可能编造或错字）
        rec = sum(g in vt for g in grams_r) / max(1, len(grams_r))   # 原文片段被转写覆盖的比例（低=漏转）
        res.append({"p": p, "prec": round(prec, 3), "rec": round(rec, 3), "ratio": round(min(prec, rec), 3), "len": len(b)})
    bad = [x for x in res if x["ratio"] < 0.9]
    os.makedirs(os.path.join(ROOT, "work", "audit"), exist_ok=True)
    json.dump({"pages": res, "low": bad}, open(os.path.join(ROOT, "work", "audit", f"vision-{bid}.json"), "w"), ensure_ascii=False, indent=1)
    if res:
        P = sum(x["prec"] * x["len"] for x in res) / sum(x["len"] for x in res)
        R = sum(x["rec"] * x["len"] for x in res) / sum(x["len"] for x in res)
        print(f"{bid}: 核对 {len(res)} 页；转写片段在原文里找得到 {P:.1%}，原文片段被转写覆盖 {R:.1%}；两项有一项低于 90% 的页 {len(bad)}：{[x['p'] for x in bad][:20]}")
    else:
        print(bid, "没有可比对的页")


if __name__ == "__main__":
    main()
