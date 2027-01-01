"""高考与写作数据：
- 冲刺讲义（gk-jy）、三句话小作文（gk-xzw）、大作文（gk-dzw）、三扣作文（gk-zw3）：视觉转写按页整理；有文字层的和文字层核对（只收能在原文里找到的日文块）。
- 大作文范文的「找错」：大模型列出语法错误 [原文片段, 改法, 理由]，原文片段必须在段落里一字不差找到才收。
- 历年真题（gk-yf1、gk-yf2）：从转写里切出「题干 + A~D 选项 + 年份」，答案从书后「参考答案」页对上题号。
输出：site/data/exam.js（J.EXAM）、site/data/writing.js（J.WRITING）
"""
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402
from llm import ask_json  # noqa: E402

JP = re.compile(r"[\u3040-\u30ff]")
RUBY = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")


def clean_ruby(x):
    """转写里的注音逐个核对：读音和汉字对不上（KANJIDIC2 逐字对齐）就去掉这个注音；含数字的（1日=ついたち）保留"""
    from kanjidic import plausible

    def f(m):
        a, r = m.group(1), m.group(2)
        return m.group(0) if re.search(r"[0-9０-９〇]", a) or plausible(a, r) else a
    return RUBY.sub(f, x)


def vpages(bid):
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, "work", "vision", bid, "v1", "p*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        bl = [{"t": b.get("t", "p"), "x": clean_ruby(str(b.get("x", "")).strip())} for b in d["data"].get("blocks", []) or [] if str(b.get("x", "")).strip() and b.get("t") != "img"]
        if bl:
            out.append({"p": d["page"], "b": bl})
    return out


def textlayer(bid):
    f = os.path.join(ROOT, "work", "text", f"{bid}.txt")
    return re.sub(r"\s", "", open(f, encoding="utf-8").read()) if os.path.exists(f) else None


def verify(pages, bid):
    """有文字层的书：日文块去掉注音后，每 6 字片段至少 80% 能在这一页的文字层（去掉注音小字）里找到才保留"""
    sys.path.insert(0, os.path.join(ROOT, "tools", "tests"))
    from t_vision import ref_text
    if not os.path.exists(os.path.join(ROOT, "work", "text", f"{bid}.spans.json")):
        return pages, 0
    drop = 0
    for pg in pages:
        ref = re.sub(r"[\s・·･]", "", ref_text(bid, pg["p"]) or "")
        ref_all = ref + re.sub(r"[\s・·･]", "", ref_text(bid, pg["p"] + 1) or "")  # 段落可能跨到下一页
        keep = []
        for b in pg["b"]:
            x = re.sub(r"[\s・·･]", "", RUBY.sub(r"\1", b["x"]))
            grams = [x[i:i + 6] for i in range(0, max(1, len(x) - 5), 3) if re.search(r"[\u3041-\u3096\u30a1-\u30fa]", x[i:i + 6])]
            # 只统计不删除：这些资料里有不少内容是嵌在 PDF 里的图片（文字层里没有），这部分只能信视觉转写
            if len(grams) >= 3 and sum(g in ref_all for g in grams) / len(grams) >= 0.8:
                drop += 1
            keep.append(b)
        pg["b"] = keep
    return pages, drop


FIXP = ("下面是高考作文辅导资料里的一篇日语范文（段落），可能含有学生水平的语法错误。请只找出【确定无疑的硬性错误】："
        "助词用错、动词/形容词活用或接续错误、词性用错（如「理想な」）、读音注音错误（如 一年 注成 ひとねん）、自他动词用错。"
        "不要列风格、用词选择、更自然的说法、标点、填空模板里的空格和〇〇。最多 6 处，没有就输出 []。"
        "每处：[原文里出错的最短片段（一字不差，不含注音标记）, 改正, 中文理由（一句话，说明是哪类错误）]。只输出 JSON 数组。\n范文：")
SOFT = re.compile(r"无明显|没有明显|不算错|基本成立|稍显|略显|更自然|更通顺|更好|建议|语气|口语|生硬|牵强|不严谨|模板|占位|〇〇")


def add_fixes(pages):
    """整页范文合在一起找错；改法挂在这一页上（pg["fix"]）"""
    cache_f = os.path.join(ROOT, "work", "fix_cache.json")
    cache = json.load(open(cache_f, encoding="utf-8")) if os.path.exists(cache_f) else {}
    n = 0
    for pg in pages:
        text = "\n".join(b["x"] for b in pg["b"] if b["t"] in ("ja", "p") and len(JP.findall(b["x"])) > 10)
        plain = RUBY.sub(r"\1", text)
        if len(JP.findall(plain)) < 80:
            continue
        key = "v3:" + plain
        if key not in cache:
            try:
                cache[key] = ask_json(FIXP + plain, system="只输出 JSON 数组。", max_tokens=1500, temperature=0, model="qwen3.8-max")
            except Exception as e:  # noqa: BLE001
                print("  找错失败", str(e)[:80])
                continue
            json.dump(cache, open(cache_f, "w", encoding="utf-8"), ensure_ascii=False)
        fx = [f for f in cache.get(key, []) if isinstance(f, list) and len(f) == 3 and f[0] and f[0] in plain and f[0] != f[1] and not SOFT.search(f[2]) and "〇" not in f[0] and len(f[1]) <= len(f[0]) + 20]
        if fx:
            pg["fix"] = fx
            n += len(fx)
    return n


QNUM = re.compile(r"^\s*(\d{1,3})\s*[.．、]\s*")
SUBH = re.compile(r"^\s*[（(]\s*([一二三四五六七八九十]+)\s*[)）]")
CAT = [("助词|格助|副助|接续助|终助", "particle"), ("敬语", "keigo"), ("授受", "giving"), ("自他", "jita"), ("动词|形容词|变形|た形|ない形|て形|ます形|使役|被动|可能", "conj")]


FOOT = re.compile(r"30\s*天搞定高考日语语法|高考日语语法思维导图全解|^\s*[\dⅠⅡⅢⅣⅤⅥ]+\s*$")


def opts(text):
    """从合并后的题目文字里切出题干和 A~D：从后往前找 D. C. B. A."""
    t = "\n".join(l for l in text.replace("\t", " ").replace("\u3000", " ").split("\n") if not FOOT.search(l))
    pos, end = [], len(t)
    for L in "DCBA":
        ms = [m for m in re.finditer(L + r"\s*[.．、]", t[:end])]
        if not ms:
            return None
        m = ms[-1]
        pos.append((L, m.start(), m.end()))
        end = m.start()
    pos.reverse()
    stem = t[:pos[0][1]].strip()
    o = [t[pos[i][2]:(pos[i + 1][1] if i < 3 else len(t))].strip().split("\n")[0].strip() for i in range(4)]
    stem = re.sub(r"\s*\n\s*", "\n", stem)
    if not stem or any(not x or len(x) > 40 for x in o):
        return None
    return stem, o


def questions_in(bid):
    """按出现顺序返回题组：[{"key": 组标识, "title": 章节名, "qs": {题号: (题干, 选项, 年份, 页)}}]"""
    groups, cur, chap, day, buf, bufp = [], None, "", "", "", 0

    def flush():
        nonlocal buf
        if cur is not None and buf:
            m = QNUM.match(buf)
            r = opts(QNUM.sub("", buf, 1)) if m else None
            if r:
                stem, o = r
                y = re.search(r"((?:19|20)\d\d)\s*年", stem)
                stem = re.sub(r"[（(]\s*(?:19|20)\d\d\s*年[^)）]*[)）]", "", stem).strip()
                cur["qs"][int(m.group(1))] = (stem, o, int(y.group(1)) if y else None, bufp)
        buf = ""

    for pg in vpages(bid):
        for b in pg["b"]:
            x = b["x"]
            if "参考答案" in x and b["t"] == "h":
                flush()
                return groups
            md = re.match(r"^\s*第\s*(\d+)\s*天\s*(.*)$", x)
            if b["t"] == "h" and md:
                flush()
                day = f"第{md.group(1)}天 {md.group(2).strip()}"
                cur = None
                continue
            if b["t"] == "h" and re.match(r"^\s*[一二三四五六七八九十]+\s+\S", x):
                flush()
                chap = x.strip()
                cur = {"key": (day, chap, chap), "title": chap, "qs": {}}  # 章下面没有小节时，题目直接挂在章上
                groups.append(cur)
                continue
            if b["t"] == "h" and ("历年真题" in x or SUBH.match(x)):
                flush()
                cur = {"key": (day, chap, x.strip()), "title": (day or chap) + ("" if "历年真题" in x else " " + x.strip()), "qs": {}}
                groups.append(cur)
                continue
            if cur is None:
                continue
            if QNUM.match(x):
                n = int(QNUM.match(x).group(1))
                if n == 1 and cur["qs"] and bid == "gk-yf1" and not buf.startswith("1"):
                    pass
                flush()
                buf, bufp = x, pg["p"]
            elif buf:
                buf += "\n" + x
    flush()
    return groups


def answers_in(bid):
    """参考答案页：按出现顺序返回 [(组标签, {题号: 答案})]"""
    out, on, label, cur = [], False, "", None
    for pg in vpages(bid):
        for b in pg["b"]:
            x = b["x"]
            if "参考答案" in x:
                on = True
                continue
            if not on:
                continue
            md = re.match(r"^\s*第\s*(\d+)\s*天", x)
            if md:
                label = f"第{md.group(1)}天"
                cur = {}
                out.append((label, cur))
                continue
            if "｜" in x and re.fullmatch(r"[A-D｜\s]+", x) and cur is not None:  # 30 天：表格（题号一行、答案一行）
                for i, a in enumerate(re.findall(r"[A-D]", x)):
                    cur[i + 1] = a
                continue
            if b["t"] == "h" and re.match(r"^\s*[一二三四五六七八九十]+\s+\S", x):
                cur = {}
                out.append((x.strip(), cur))  # 新的一章：后面没有（一）的话，答案直接属于这一章
                continue
            ms = SUBH.match(x)
            if ms:
                cur = {}
                out.append(((label or "") + "（" + ms.group(1) + "）", cur))
            for n, a2 in re.findall(r"(\d{1,3})\s*[.．、]\s*([A-D])\b", x):
                if cur is None:
                    cur = {}
                    out.append((label, cur))
                cur[int(n)] = a2
    return [(l, c) for l, c in out if c]


def parse_real(bid, src):
    G, A = questions_in(bid), answers_in(bid)
    qgroups = [g for g in G if g["qs"]]
    out, matched, skipped = [], 0, []
    if bid == "gk-yf2":  # 按「第N天」对上
        amap = {l: c for l, c in A}
        for g in qgroups:
            m = re.match(r"第(\d+)天", g["key"][0] or "")
            key = f"第{m.group(1)}天" if m else None
            ans = amap.get(key)
            if not ans or max(ans) < max(g["qs"]):
                skipped.append((key, len(g["qs"]), len(ans or {})))
                continue
            matched += 1
            out += [(g, n, q, ans[n]) for n, q in g["qs"].items() if n in ans]
    else:  # 思维导图：答案按出现顺序一组一组排；两边组数相同、每组最大题号相同才算对上
        if len(A) == len(qgroups):
            for g, (lab, ans) in zip(qgroups, A):
                if max(ans) == max(g["qs"]):
                    matched += 1
                    out += [(g, n, q, ans[n]) for n, q in g["qs"].items() if n in ans]
                else:
                    skipped.append((g["title"], max(g["qs"]), max(ans)))
        else:
            skipped.append(("组数不同", len(qgroups), len(A)))
    res = []
    for g, n, (stem, o, y, p), a in out:
        cat = next((c for rx, c in CAT if re.search(rx, g["title"])), "particle")
        res.append({"id": f"{bid}:{J(g['title'])}:{n}", "q": stem, "o": o, "a": a, "y": y, "src": f"{src} · {g['title'].strip()}", "c": cat, "p": p})
    print(f"  {bid}: 题组 {len(qgroups)}，答案组 {len(A)}，对上 {matched} 组，题 {len(res)}；没对上的组 {skipped[:6]}")
    return res, sum(len(g["qs"]) for g in qgroups), len(A)


def J(s):
    import hashlib
    return hashlib.md5(s.encode()).hexdigest()[:6]


def main():
    E, W = {}, {}
    for bid, key, dest in (("gk-jy", "jy", E), ("gk-xzw", "xzw", W), ("gk-dzw", "dzw", W), ("gk-zw3", "zw3", W), ("gk-tk", "tk", E)):
        pages = vpages(bid)
        if not pages:
            continue
        pages, drop = verify(pages, bid)
        if key == "dzw":
            print("  找错", add_fixes(pages), "处")
        dest[key] = pages
        print(bid, len(pages), "页", sum(len(p["b"]) for p in pages), "块，其中能在文字层里找到的", drop, "块")
    real = []
    for bid, src in (("gk-yf1", "思维导图全解"), ("gk-yf2", "30天搞定")):
        r, nq, nk = parse_real(bid, src)
        print(bid, "题", nq, "答案", nk, "对上", len(r))
        real += r
    if real:
        E["real"] = real
    real_topics = []
    cur = None
    for pg in vpages("gk-zw3")[:16]:
        for b in pg["b"]:
            m = re.match(r"^\s*((?:19|20)\d\d)\s*年\s*写作", b["x"])
            if b["t"] == "h" and m:
                cur = {"y": int(m.group(1)), "d": [], "t": ""}
                real_topics.append(cur)
                continue
            if b["t"] == "h":
                cur = None
                continue
            if cur is not None and b["t"] != "img":
                cur["d"].append(RUBY.sub(r"\1", b["x"]))
                mt = re.search(r"以「([^」]+)」为题", b["x"])
                if mt and not cur["t"]:
                    cur["t"] = mt.group(1)
    topics = [{"t": f"{x['y']} 年高考：{x['t'] or '（见要求）'}", "r": "\n".join(x["d"])} for x in real_topics if x["d"]]
    print("历年作文真题", len(topics), [x["t"] for x in topics][:4])
    W["topics"] = topics + [{"t": "私の一番の思い出", "r": "写作要点：1. 是什么事 2. 为什么印象深刻 3. 从中学到了什么。字数 300～350 字，使用「です・ます」体。"},
                   {"t": "日本語を勉強して", "r": "写作要点：1. 为什么学日语 2. 学习中的困难和办法 3. 今后的打算。300～350 字，です・ます体。"},
                   {"t": "スマートフォンと私たちの生活", "r": "写作要点：1. 手机带来的方便 2. 带来的问题 3. 你的看法和建议。300～350 字，です・ます体。"},
                   {"t": "感謝の気持ち", "r": "写作要点：1. 想感谢谁 2. 他/她为你做了什么 3. 你想对他/她说的话。300～350 字，です・ます体。"},
                   {"t": "私の町", "r": "写作要点：1. 你的家乡在哪里、有什么特点 2. 你喜欢的地方 3. 希望家乡将来变成什么样。300～350 字，です・ます体。"}]
    open(os.path.join(ROOT, "site", "data", "exam.js"), "w", encoding="utf-8").write("/* 自动生成：tools/build_exam.py */\nJ.EXAM = " + json.dumps(E, ensure_ascii=False, separators=(",", ":")) + ";\n")
    open(os.path.join(ROOT, "site", "data", "writing.js"), "w", encoding="utf-8").write("/* 自动生成：tools/build_exam.py */\nJ.WRITING = " + json.dumps(W, ensure_ascii=False, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
