"""内容审计：词表、课文、语法、假名、音频、字体、课本复刻是否齐全一致。
用法：tools/.venv/bin/python tools/tests/t_data.py      结果打印并写 work/audit/data.json
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "tools"))
from tts import akey, path_of  # noqa: E402

D = os.path.join(ROOT, "site", "data")
KANA = re.compile(r"^[\u3040-\u30ffー・〜～ 　]+$")


def load_js(f, marker="] = "):
    t = open(f, encoding="utf-8").read()
    return json.loads(t[t.index(marker) + len(marker):].rstrip().rstrip(";"))


def has_audio(text, v="N"):
    return os.path.exists(path_of(akey(text.strip(), v)))


def main():
    rep, bad = {}, 0
    # 单词
    for f in sorted(glob.glob(os.path.join(D, "words-*.js"))):
        b = os.path.basename(f)[6:-3]
        ws = load_js(f)
        nokana = [w for w in ws if not KANA.match(w[2] or "")]
        nozh = [w for w in ws if not (w[5] or "").strip()]
        aud = sum(has_audio(w[1] if re.search(r"[\u3400-\u9fff]", w[1]) else w[2]) for w in ws)
        rep[f"words-{b}"] = {"n": len(ws), "假名不是纯假名": len(nokana), "缺中文": len(nozh), "有声音": f"{aud}/{len(ws)}", "例": [w[1] + "/" + w[2] for w in nokana[:5]]}
    # 课文
    for f in sorted(glob.glob(os.path.join(D, "lessons-*.js"))):
        b = os.path.basename(f)[8:-3]
        d = load_js(f)
        sents = zh_need = zh_ok = aud = 0
        for L in d["lessons"]:
            for s in L["secs"]:
                for x in s["b"]:
                    for t in x.get("s", []):
                        sents += 1
                        aud += has_audio(t, x.get("v", "N")) or has_audio(t, "N")
                    if "zh" in x and x.get("t") in ("d", "ja"):
                        zh_need += 1
                        zh_ok += bool(x["zh"])
        rep[f"lessons-{b}"] = {"课": len([L for L in d["lessons"] if isinstance(L["n"], int)]), "句子": sents, "有声音": f"{aud}/{sents}", "中文译文": f"{zh_ok}/{zh_need}"}
    # 假名
    K = load_js(os.path.join(D, "kana.js"), "J.KANA = ")
    base = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"
    miss = [c for c in base + "".join(chr(ord(c) + 0x60) for c in base) if not (K.get(c) or {}).get("st") or not (K.get(c) or {}).get("o")]
    rep["kana"] = {"字": len(K), "缺笔顺或字源": miss}
    bad += len(miss)
    # 语法
    g = load_js(os.path.join(D, "grammar.js"), "J.GRAMMAR = ")
    rep["grammar"] = {"语法点": len(g["points"]), "无例句": sum(1 for p in g["points"] if not p["ex"]), "总表": {k: len(v) for k, v in g["tables"].items()}}
    # 课本复刻
    from books import BOOKS, pdf_path  # noqa: E402
    import pymupdf
    miss_pages = {}
    for bid, *_ in BOOKS:
        n = pymupdf.open(pdf_path(bid)).page_count
        have = len(glob.glob(os.path.join(ROOT, "site", "books", bid, "img", "p*.webp")))
        if have != n or not os.path.exists(os.path.join(ROOT, "site", "books", bid, "index.html")):
            miss_pages[bid] = f"{have}/{n}"
    rep["books"] = {"本数": len(BOOKS), "不完整": miss_pages}
    bad += len(miss_pages)
    # 字体覆盖：数据里出现的日文字符，字体子集里都要有
    from fontTools.ttLib import TTFont
    cmap = set(TTFont(os.path.join(ROOT, "site", "media", "fonts", "klee-400.woff2")).getBestCmap())
    used = set()
    for f in glob.glob(os.path.join(D, "*.js")):
        if "audio-" in f or "f0-" in f or "manifest" in f:
            continue
        used |= set(re.findall(r"[\u3040-\u30ff\u3400-\u9fff]", open(f, encoding="utf-8").read()))
    from kanjidic import load as kd
    jp = set(kd()) | {chr(c) for c in range(0x3040, 0x3100)}
    full = set(TTFont(os.path.join(ROOT, "work", "vendor", "KleeOne-Regular.ttf")).getBestCmap())
    # 子集漏掉的字：原字体里有、子集里没有。原字体本来就没有的（简体中文字，如 两 众）由系统中文字体显示
    nof = sorted(c for c in used if c in jp and ord(c) in full and ord(c) not in cmap)
    rep_src = sorted(c for c in used if c in jp and ord(c) not in full)
    rep["fonts"] = {"用到的字符（假名汉字）": len(used), "子集漏掉": len(nof), "例": "".join(nof[:40]), "原字体就没有（简体字，系统字体显示）": len(rep_src)}
    bad += len(nof)
    json.dump(rep, open(os.path.join(ROOT, "work", "audit", "data.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    for k, v in rep.items():
        print(k, v)
    sys.exit(min(bad, 100))


if __name__ == "__main__":
    main()
