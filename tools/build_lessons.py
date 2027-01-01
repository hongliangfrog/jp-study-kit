"""课文数据：把视觉转写的课本页切成「课 → 栏目 → 块」，合并跨页的句子，抽出讲解里的语法点（例句和课本译文），
给日文自动注音、配中文参考译文（大模型，缓存）、按说话人选配音、标出助词位置（助词填空用）。
用法：tools/.venv/bin/python tools/build_lessons.py 书号 [--no-llm]
输出：site/data/lessons-{书号}.js（J.LESSONS[书号]）、work/tts/lessons-{书号}.json、work/audit/lessons-{书号}.json
"""
import argparse
import glob
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402
from furigana import furi, plain, tokens  # noqa: E402

KIND = [("vocab", r"生词表|生詞|新出語|単語|生词|词汇"), ("grammar", r"讲\s*解|解\s*説|语法|文法|句型|解释"), ("ex", r"练\s*习|練\s*習|総合練習|综合练习|自我检测"),
        ("task", r"やりましょう|やってみよう|書きましょう|任务"), ("step", r"ステップ|読みましょう|聞きましょう|話しましょう|話し合いましょう|会話|基本课文|应用课文|基本課文|応用課文|课文|本文|会话"),
        ("tip", r"加油站|小建议|说一说|读一读|ウォーミングアップ|振り返り|单元小结|目標|关联|関連語彙|小贴士|文化|コラム")]
JP = re.compile(r"[\u3040-\u30ff]")
END = re.compile(r"[。！？!?」』）)…]$")


def kind_of(h):
    for k, rx in KIND:
        if re.search(rx, h):
            return k
    return "other"


def load(bid, tag="v1"):
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, "work", "vision", bid, tag, "p*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        if d.get("kind") not in ("lesson", "plain"):
            continue
        bl = d["data"].get("blocks") or []
        if d.get("kind") == "plain":
            # plain 模式只有 h / p / zh / ja / img：p 是正文段落，日文的当 ja，中文的当 zh；lv 默认 3，「第N課」大标题当 2
            bl = [dict(b, t=("ja" if JP.search(re.sub(r"\{([^|{}]+)\|[^{}]+\}", r"\1", str(b.get("x", "")))) and not re.search(r"[\u4e00-\u9fff]{3,}[，。；：]", str(b.get("x", ""))) else "zh") if b.get("t") == "p" else b.get("t"),
                          **({"lv": 2} if b.get("t") == "h" and re.match(r"^\s*第\s*\d+\s*[課课]", str(b.get("x", ""))) and "lv" not in b else {})) for b in bl]
        out.append((d["page"], d["data"].get("page_no"), bl))
    return out


def segment(pages, cap=16):
    lessons, cur, sec, unit, appendix = [], None, None, "", None
    for page, pno, blocks in pages:
        first = True
        nums = {int(m.group(1)) for b in blocks if b.get("t") == "h" for m in [re.match(r"^\s*第\s*(\d+)\s*[課课]", str(b.get("x", "")))] if m}
        alltxt = "".join(str(b.get("x", "")) for b in blocks)
        if len(nums) >= 2 and appendix is None and not re.search(r"录音文字资料|録音文字資料|听力原文", alltxt) and not any(b.get("t") == "d" for b in blocks):
            continue  # 单元导读页：一页上列了好几课的标题（没有会话），跳过
        for b in blocks:
            t, x = b.get("t"), str(b.get("x", "")).strip()
            if t == "h":
                m = re.match(r"^\s*第\s*(\d+)\s*[課课]\s*(.*)$", x)
                if re.search(r"第[一二三四五六七八九十\d]+单元|単元[一二三四五六七八九十]", x) and (b.get("lv") or 3) <= 2 and not re.search(r"小结|振り返り|総合練習", x):
                    unit = x
                    continue
                if m and appendix is not None:
                    sec = {"h": x, "k": "step", "lv": 3, "b": []}  # 录音文字资料里的「第N課」是小节
                    appendix["secs"].append(sec)
                    first = False
                    continue
                if m and re.search(r"[…\.．]{3,}|\.{2,}\s*\d+$", x):
                    continue  # 目录页
                if m:
                    n = int(m.group(1))
                    done = [l["n"] for l in lessons if isinstance(l["n"], int)]
                    if done and n < max(done) - 1:
                        cur, sec, stop = None, None, True  # 课号倒回去了：已经到书末附录
                        continue
                    if n in done:
                        if cur is not None and cur["n"] == n and not cur["t"] and m.group(2).strip():
                            cur["t"] = m.group(2).strip()  # 课首页只印「第N課」，标题从页眉补上
                        continue  # 每页页眉上重复的「第N課」
                if m and ((b.get("lv") or 3) <= 2 or (m.group(2) and not cur)) and not locals().get("stop"):
                    cur = {"n": int(m.group(1)), "t": m.group(2).strip(), "unit": unit, "p0": page, "p1": page, "secs": []}
                    lessons.append(cur)
                    sec = None
                    continue
                if re.search(r"单元小结|単元.*振り返り", x) and cur:
                    cur = {"n": f"U{len([l for l in lessons if str(l['n']).startswith('U')]) + 1}", "t": "单元小结", "unit": unit, "p0": page, "p1": page, "secs": []}
                    lessons.append(cur)
                    sec = None
                if re.search(r"录音文字资料|録音文字資料|听力原文", x):
                    appendix = {"n": "T", "t": "录音文字资料", "unit": "附录", "p0": page, "p1": page, "secs": []}
                    lessons.append(appendix)
                    cur, sec = appendix, None
                    continue
                if re.search(r"^(词\s*汇\s*表|语法项目|学习评价)", x) and appendix:
                    cur = None
                    continue
                if cur is None:
                    continue
                if re.match(r"^\s*(?:[\d１-９]+\s*[.．、]|[（(]\s*[\d１-９]+\s*[)）]|[①-⑳])", x) and sec is not None:
                    sec["b"].append({"t": "sh", "x": x, "p": page})  # 带编号的小标题（语法点、练习题号、活动）留在当前栏目里
                    first = False
                    continue
                k = kind_of(x)
                if not cur["t"] and k == "other" and len(x) <= 24 and not cur["secs"]:
                    cur["t"] = x  # 课号单独一行，下一行是课题
                    continue
                if k == "other" and sec is not None and sec["k"] in ("step", "task", "ex"):
                    k = sec["k"]  # 课文里的小标题（短文题目、情景说明）跟着上一个栏目
                sec = {"h": x, "k": k, "lv": b.get("lv") or 3, "b": []}
                cur["secs"].append(sec)
                cur["p1"] = page
                first = False
                continue
            if cur is None:
                continue
            if isinstance(cur.get("n"), int) and page - cur["p0"] > cap:
                cur, sec = None, None  # 一课最多十几页；再往后是书末附录
                continue
            if sec is None:
                sec = {"h": "", "k": "warm", "lv": 3, "b": []}
                cur["secs"].append(sec)
            cur["p1"] = page
            nb = {k: v for k, v in b.items() if k in ("t", "x", "sp", "n", "kana", "acc", "kanji", "pos", "zh")}
            nb["p"] = page
            prev = sec["b"][-1] if sec["b"] else None
            # 跨页接着写的句子：新页第一个块和上一块同类型、上一块没写完
            if first and prev and prev["t"] == t and t in ("ja", "d", "zh") and not END.search(str(prev.get("x", ""))) and (t != "d" or not b.get("sp")):
                prev["x"] = str(prev["x"]) + x
            else:
                sec["b"].append(nb)
            first = False
    return lessons


EX = re.compile(r"^\s*[（(]\s*(\d+)\s*[)）]\s*(.+?)\s*[/／]\s*(.+)$")


def grammar_points(sec):
    """讲解：「1. Vて」开头一个语法点；◆ 是课文原句；(1) 日文 / 中文 是例句（课本自带译文）"""
    pts, cur = [], None
    for b in sec["b"]:
        x = str(b.get("x", ""))
        if b["t"] == "sh":
            m = re.match(r"^\s*(?:([\d１-９]+)\s*[.．、]|[（(]\s*([\d１-９]+)\s*[)）]|([①-⑳]))\s*(.+)$", x)
            cur = {"n": (m.group(1) or m.group(2) or str("①②③④⑤⑥⑦⑧⑨⑩".find(m.group(3) or "") + 1)) if m else len(pts) + 1, "form": (m.group(4) if m else x).strip(), "key": [], "ex": [], "note": [], "table": [], "p": b["p"]}
            pts.append(cur)
            continue
        for line in x.split("\n"):
            line = line.strip()
            if not line:
                continue
            if cur is None:
                continue
            e = EX.match(line)
            mb = re.match(r"^\s*▶\s*(.+?)\s*[（(]([^（）()]*)[)）]\s*$", line)
            if mb and JP.search(mb.group(1)) and not JP.search(mb.group(2)):
                cur["ex"].append([mb.group(1).strip(), mb.group(2).strip()])  # 标日：▶ 例句（译文）
                continue
            if line.startswith("——") and cur["ex"]:
                m2 = re.match(r"^——\s*(.+?)\s*(?:[（(]([^（）()]*)[)）])?\s*$", line)
                if m2:
                    a, z = cur["ex"][-1][0], cur["ex"][-1][1]
                    cur["ex"][-1] = [a + "\n——" + m2.group(1), (z + " —— " + (m2.group(2) or "")).strip(" —")]
                continue
            if line.startswith("◆"):
                cur["key"].append(line.lstrip("◆ ").strip())
            elif e and JP.search(e.group(2)):
                cur["ex"].append([e.group(2).strip(), e.group(3).strip()])
            elif re.match(r"^\s*[（(]\s*\d+\s*[)）]\s*\S", line) and JP.search(line):
                cur["ex"].append([re.sub(r"^\s*[（(]\s*\d+\s*[)）]\s*", "", line).strip(), ""])  # 课本只给日文例句（高中必修）
            elif b["t"] == "zh" or not JP.search(line):
                cur["note"].append(line)
            else:
                cur["table"].append(line)
    return pts


SPLIT = re.compile(r"(?<=[。！？!?])(?![」』）)])")


def sentences(x):
    x = re.sub(r"[*＊▶◆]|^\s*——", "", plain(x).replace("\n", ""))
    x = re.sub(r"[（(][^（）()\u3040-\u30ff]*[\u4e00-\u9fff][^（）()\u3040-\u30ff]*[)）]", "", x)  # 去掉夹在日文里的中文括注
    return [s.strip() for s in SPLIT.split(x) if s.strip() and re.search(r"[\u3041-\u3096\u30a1-\u30fa\u4e00-\u9fff]", s)]


PART = {"は", "が", "を", "に", "で", "へ", "と", "から", "まで", "も", "の", "や", "より"}


def particles(s):
    """助词位置：[[字符位置, 助词], ...]（只取格助词/系助词/副助词里常考的）"""
    out, pos = [], 0
    for surf, rd, p1, p2 in tokens(s):
        if p1 == "助詞" and surf in PART and p2 in ("格助詞", "係助詞", "副助詞", "並立助詞", "準体助詞", "接続助詞") and not (surf == "の" and p2 == "準体助詞"):
            out.append([pos, surf])
        pos += len(surf)
    return out


VOICE = {("F", "t"): "N2", ("M", "t"): "K2", ("F", "a"): "N", ("M", "a"): "K"}


def enrich(bid, lessons, use_llm):
    from translate import speakers, translate
    tts, audit = [], {"no_zh": 0, "lines": 0}
    ctx = {"c8n": "人教版初中日语八年级", "c9": "人教版初中日语九年级", "g1": "人教版高中日语必修第一册", "g2": "人教版高中日语必修第二册", "bj1": "新版标准日本语初级上册", "bj2": "新版标准日本语初级下册"}.get(bid, "日语课本")

    def one(L):
        need = []
        names = []
        for sec in L["secs"]:
            for b in sec["b"]:
                if b["t"] == "d":
                    sp = str(b.get("sp", "")).strip()
                    if sp and sp not in names:
                        names.append(sp)
                if b["t"] in ("d", "ja") and sec["k"] in ("step", "task", "warm", "tip", "other") and JP.search(str(b.get("x", ""))):
                    need.append(plain(str(b["x"])).replace("\n", ""))
        zh = translate(need, f"{ctx} 第{L['n']}课「{L['t']}」") if use_llm and need else [""] * len(need)
        zmap = dict(zip(need, zh))
        spk = speakers(names, "\n".join(f"{b.get('sp')}：{plain(str(b.get('x')))}" for s in L["secs"] for b in s["b"] if b["t"] == "d")) if use_llm and names else {}
        vmap, alt = {}, ["N2", "K2", "N", "K"]
        for i, n in enumerate(names):
            g = spk.get(n) if isinstance(spk, dict) else None
            v = VOICE.get(tuple(g[:2])) if isinstance(g, list) and len(g) >= 2 else None
            if re.search(r"先生|老师|母|父|おばあ|おじい", n):
                v = v if v in ("N", "K") else ("N" if g and g[0] == "F" else "K")
            vmap[n] = v or alt[i % 4]
        L["voices"] = vmap
        for sec in L["secs"]:
            if sec["k"] == "grammar":
                sec["g"] = grammar_points(sec)
                miss = [plain(a) for gp in sec["g"] for a, z in gp["ex"] if not z]
                if miss and use_llm:
                    zz = dict(zip(miss, translate(miss, f"{ctx} 第{L['n']}课 语法例句")))
                    for gp in sec["g"]:
                        gp["ex"] = [[a, z or zz.get(plain(a), "")] + ([] if z else ["ai"]) for a, z in gp["ex"]]
                for gp in sec["g"]:
                    gp["key"] = [{"x": furi(k), "s": sentences(k)} for k in gp["key"]]
                    gp["ex"] = [{"x": furi(e[0]), "zh": e[1], "s": sentences(e[0]), "pt": [particles(s) for s in sentences(e[0])], **({"ai": 1} if len(e) > 2 else {})} for e in gp["ex"]]
                    for e in gp["key"] + gp["ex"]:
                        for s in e["s"]:
                            tts.append([s, "N"])
                continue
            for b in sec["b"]:
                x = str(b.get("x", ""))
                if b["t"] in ("d", "ja") and JP.search(x):
                    p = plain(x).replace("\n", "")
                    b["f"] = furi(x.replace("\n", "")) if b["t"] == "d" or "\n" not in x else "\n".join(furi(l) for l in x.split("\n"))
                    b["s"] = sentences(x)
                    if sec["k"] in ("step", "task", "warm", "tip", "other"):
                        b["zh"] = zmap.get(p, "")
                        audit["lines"] += 1
                        audit["no_zh"] += 0 if b["zh"] else 1
                        b["pt"] = [particles(s) for s in b["s"]]
                    v = vmap.get(str(b.get("sp", "")).strip(), "N") if b["t"] == "d" else "N"
                    b["v"] = v
                    for s in b["s"]:
                        tts.append([s, v])
        return L

    with ThreadPoolExecutor(max_workers=1) as ex:  # 视觉转写还在跑，这里只用 1 个并发，总数不超过 3
        lessons = list(ex.map(one, lessons))
    return lessons, tts, audit


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("book")
    ap.add_argument("--no-llm", action="store_true")
    a = ap.parse_args()
    src = a.book
    lessons = segment(load(src), cap=12 if a.book.startswith("bj") else 16)
    import difflib
    for L in lessons:  # 课题以课首页的大标题为准（页眉上的有时漏字）
        for sec in L["secs"][:2]:
            h = plain(sec["h"])
            if h and L["t"] and len(h) >= len(plain(L["t"])) and difflib.SequenceMatcher(None, h, plain(L["t"])).ratio() > 0.85 and h != plain(L["t"]):
                L["t"], sec["h"] = sec["h"], ""
                break
    lessons, tts, audit = enrich(a.book, lessons, not a.no_llm)
    for L in lessons:
        for sec in L["secs"]:
            for b in sec["b"]:
                b.pop("p", None) if b.get("t") not in ("img", "sh") else None
    out = {"book": a.book, "lessons": lessons}
    js = f"/* 自动生成：tools/build_lessons.py {a.book}。日文：课本原文（视觉转写，已和 OCR/文字层核对）；注音：课本原注 + 自动；中文：课本译文或 AI 参考译文 */\n(J.LESSONS = J.LESSONS || {{}})[{json.dumps(a.book)}] = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(ROOT, "site", "data", f"lessons-{a.book}.js"), "w", encoding="utf-8").write(js)
    json.dump(tts, open(os.path.join(ROOT, "work", "tts", f"lessons-{a.book}.json"), "w", encoding="utf-8"), ensure_ascii=False)
    os.makedirs(os.path.join(ROOT, "work", "audit"), exist_ok=True)
    json.dump({"audit": audit, "lessons": [(L["n"], L["t"], L["p0"], L["p1"], [s["h"] + ":" + s["k"] for s in L["secs"]]) for L in lessons]},
              open(os.path.join(ROOT, "work", "audit", f"lessons-{a.book}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    gp = sum(len(s.get("g", [])) for L in lessons for s in L["secs"])
    print(f"{a.book}: {len(lessons)} 课/块，语法点 {gp}，朗读句子 {len(tts)}，译文缺 {audit['no_zh']}/{audit['lines']}，{len(js) // 1024} KB")


if __name__ == "__main__":
    main()
