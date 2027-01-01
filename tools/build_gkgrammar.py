"""高考语法两本书的讲解部分（真题部分在 build_exam.py）：
- gk-yf2《30 天搞定高考日语语法》：30 天，每天若干语法点（接续、说明、拓展、例句「日文 / 中文」）。
- gk-yf1《高考日语语法思维导图全解》：第一章 45 张思维导图（按分支整理成条目）、第二章 112 个常考句型详解、190 个句型汇总表。
日文例句来自扫描页的视觉转写（注音逐个用 KANJIDIC2 核对，对不上的改用自动注音），中文是书上原有的译文。
用法：tools/.venv/bin/python tools/build_gkgrammar.py
输出：site/data/gkgrammar.js（J.GKG）、work/tts/gkgrammar.json
"""
import glob
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402
from build_lessons import sentences  # noqa: E402
from furigana import furi  # noqa: E402

KANA = re.compile(r"[\u3041-\u3096\u30a1-\u30fa]")
RUBY = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")
FOOT = re.compile(r"30\s*天搞定高考日语语法|高考日语语法思维导图全解|^\s*\d{1,3}\s*$|^（续表）$|^\s*第\s*\d{1,2}\s*天\s*$")  # 页眉页脚、页码、「第 11 天」书眉
META = re.compile(r"^\s*[{]?(接\s*续|说\s*明|拓\s*展|补\s*充\s*\d*|注\s*意|重点提示|区\s*别|辨\s*析)[}]?\s*[｜:：]?\s*")
PT = re.compile(r"^\s*(\d{1,3})\s*[.．、]?\s+(.+)$|^\s*(\d{1,3})\s*[.．、]\s*(.+)$")
TTS = []
_JPK = None


def is_ja(x):
    """日文句子：没有简体中文专用字（KANJIDIC 里没有的汉字），且假名占得够多"""
    global _JPK
    if _JPK is None:
        from kanjidic import load
        # 只认常用汉字（有年级、频度或 JLPT 标记）：KANJIDIC2 也收了「从个没吃决种」这类字，光看收没收会把中文当日文
        _JPK = {c for c, v in load().items() if v.get("g") or v.get("f") or v.get("j")}
    t = RUBY.sub(r"\1", x)
    han = re.findall(r"[\u4e00-\u9fff]", t)
    if any(c not in _JPK for c in han):
        return False
    k = len(KANA.findall(t))
    return k > 0 and k / max(1, k + len(han)) >= 0.2


def jp_chars(x):
    """没有简体中文专用字（汉字都在 KANJIDIC 里）"""
    is_ja("")  # 确保字表已加载
    return all(c in _JPK for c in re.findall(r"[\u4e00-\u9fff]", RUBY.sub(r"\1", x)))


def _furi(p):
    """自动注音；读音必须全是假名且和原字不同，否则去掉（防「{吃完|吃完}」这类）"""
    out = RUBY.sub(lambda m: m.group(0) if re.fullmatch(r"[\u3041-\u3096\u30a1-\u30fcー]+", m.group(2)) and m.group(1) != m.group(2) else m.group(1), furi(p))
    # 语法术语「て形・ば形・たら形・ます形」的「形」读 けい，自动注音会读成 かたち
    return re.sub(r"(^|[\u3041-\u3096\u30a1-\u30fc」])\{形\|(?:かたち|がた)\}", r"\1{形|けい}", out)


PAREN = re.compile(r"(「[^「」]*」|『[^『』]*』|（[^（）]*）|\([^()]*\)|“[^“”]*”)")
DELIM = re.compile(r"(\s*(?:[/／｜、，,；;：:\u2460-\u2473\u2776-\u277f★☆◆▶➜→]|⭐|🚩|❗)\s*)")


def smart(x):
    """说明文字的注音：先切出「…」『…』（…）“…”，其余部分再按 / ｜ 、 ， ； 切成小段，每段单独判断：
    日文段自动注音；中文段只保留转写时带的、读音核对得上的注音。
    整句一起判断会给「食べ始める / 开始吃」「想吐、匂いがする」里的中文注上日语读音。
    「…」『…』里的一律当日文（中文用 “” 引号）；没有假名的短日文词宁可不注，也不乱注。"""
    from build_exam import clean_ruby

    def piece(s):
        return _furi(s) if s.strip() and is_ja(s) else clean_ruby(s)

    def flat(s):
        return "".join(t if i % 2 else piece(t) for i, t in enumerate(DELIM.split(s)))

    def line(ln):
        out = []
        for i, s in enumerate(PAREN.split(ln)):
            if not s:
                continue
            if i % 2 == 0:
                out.append(flat(s))
            elif s[0] in "「『":
                inner = s[1:-1]
                out.append(s[0] + (_furi(inner) if jp_chars(inner) and inner.strip() else clean_ruby(inner)) + s[-1])
            else:
                out.append(s[0] + line(s[1:-1]) + s[-1])  # “今にも（眼看）…”：引号里还有括号
        return "".join(out)
    return "\n".join(line(ln) for ln in str(x).split("\n"))


def pages(bid):
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, "work", "vision", bid, "v1", "p*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        out.append((d["page"], [b for b in d["data"].get("blocks", []) or [] if str(b.get("x", "")).strip() and b.get("t") != "img" and not FOOT.search(str(b.get("x", "")).strip())]))
    return out


def example(line):
    """「☆ 日文 / 中文」或「➜ 例1 / 例2」→ {"x": 注音日文, "zh": 中文, "s": [朗读句]}；不是例句返回 None"""
    t = re.sub(r"^\s*[☆★◆▶➜→]+\s*", "", line).strip()
    if not KANA.search(RUBY.sub(r"\1", t)):
        return None
    parts, zh0 = [], []
    for p in re.split(r"\s*[/／]\s*", t):
        p = p.strip().strip("｜ ")
        mk = re.search(r"[★⭐🚩❗]", p)
        if mk:  # 「例句。★半年+3个月=9个月」：★ 后面是中文备注
            p, note = p[:mk.start()], p[mk.end():]
            zh0.append(RUBY.sub(r"\1", note).strip())
        m = re.search(r"[（(]([^（）()]*)[）)]\s*$", p)  # 句末括号里的中文译文：「パンが食べたい。（我想吃面包。）」
        if m and not is_ja(m.group(1)) and re.search(r"[\u4e00-\u9fff]", m.group(1)):
            zh0.append(clean_ruby_plain(m.group(1)))
            p = p[:m.start()].strip()
        if p:
            parts.append(p)
    if not parts or not is_ja(parts[0]):
        return None  # 中文说明里夹着几个日语词，不当例句
    ja = [p for p in parts if is_ja(p)]
    zh = [RUBY.sub(r"\1", p) for p in parts if not is_ja(p)] + [z for z in zh0 if z]
    jtxt = " / ".join(ja)
    ss = [s for j in ja for s in sentences(j)]
    for s in ss:
        TTS.append([s, "N"])
    return {"x": _furi(jtxt), "zh": " / ".join(zh), "s": ss}


def clean_ruby_plain(x):
    return RUBY.sub(r"\1", x).strip()


def blank(form, e):
    """句型辨认题：在例句里找到句型本身（只出现一次的那一段），挖空。
    返回 [挖掉的文字, 带注音的挖空句]；找不到或会有歧义就返回 None。"""
    f = re.sub(r"[（(][^）)]*[）)]", "", RUBY.sub(r"\1", form))
    pieces = set()
    for a in re.split(r"\s*[/／・、，]\s*|\s+", f):
        for pc in re.split(r"[～〜~…．.＋+]+|[A-Za-z][-－A-Za-z]*\S*", a):
            pc = pc.strip("「」『』 ")
            if re.fullmatch(r"[\u3041-\u3096\u30a1-\u30fcー\u4e00-\u9fff々]+", pc or "") and pc not in ("だ", "です"):
                pieces.add(pc)
    if len(e["s"]) != 1:
        return None
    s = e["s"][0]
    for pc in sorted(pieces, key=len, reverse=True):
        if len(pc) >= 2 and s.count(pc) == 1 and len(s) - len(pc) >= 4:  # 单个助词（が/に…）常常两个都对，不出
            i = s.index(pc)
            return [pc, _furi(s[:i]) + "（　　）" + _furi(s[i + len(pc):])]
    return None


def nex(q):
    return len(q["ex"]) + sum(len(m[2]) for m in q["more"])


def add_blanks(form, exs):
    for e in exs:
        b = blank(form, e)
        if b:
            e["b"] = b


END = re.compile(r"[。！？!?」』）)…”~～]\s*$")


def join_wrapped(lines):
    """例句折行接回去：转写时一个例句常被拆成两块（「…／和母亲商」+「量留学的事情之后…」，跨页也会）"""
    out = []
    for x in lines:
        if out and re.match(r"^\s*[☆★➜→]", out[-1]) and not END.search(out[-1]) and not META.match(x) \
                and not re.match(r"^\s*([☆★➜→]|\d{1,3}\s*[.．、]|第\s*\d)", x) and "｜" not in x:
            plain = RUBY.sub(r"\1", x)
            if re.search(r"[/／]", out[-1]) and not KANA.search(plain):  # 中文译文接着上一行（日文是整句、译文没写完才接）
                ja, zh = re.split(r"[/／]", out[-1], 1)
                if re.search(r"[。！？!?]", ja) and not re.search(r"[。！？!?…”」』]\s*$", zh):
                    out[-1] += x.strip()
                    continue
        if out and re.match(r"^\s*[☆★➜→]", out[-1]) and re.search(r"[/／]\s*（[^）]{1,4}）\s*$", out[-1]) and not KANA.search(RUBY.sub(r"\1", x)) \
                and not META.match(x) and re.search(r"[。！？]\s*$", x):  # 「…。/（他）」+「虽然是留学生，……。」
            out[-1] += x.strip()
            continue
        if out and re.match(r"^\s*[☆★➜→]", out[-1]) and not END.search(out[-1]) and not META.match(x) \
                and not re.match(r"^\s*([☆★➜→]|\d{1,3}\s*[.．、]|第\s*\d)", x) and "｜" not in x:
            if not re.search(r"[/／]", out[-1]) and (re.search(r"[/／]", x) or END.search(x)):  # 日文句子折行
                out[-1] += x.strip()
                continue
        out.append(x)
    return out


def body(lines):
    """一个语法点下面的各行 → {conn, desc[], ex[], more[[标题, 文字, 例句[], 表格行[]]], table[]}
    「补充 1 / 拓展 / 注意」后面的例句和表格跟着那一条走，不和主例句混在一起。"""
    o = {"conn": "", "desc": [], "ex": [], "more": [], "table": []}
    cur = None  # 当前的补充条目
    for x in join_wrapped(lines):
        m = META.match(x)
        if m:
            k, rest = re.sub(r"\s", "", m.group(1)), x[m.end():].strip()
            if k == "接续":
                o["conn"] = RUBY.sub(r"\1", rest)
            elif k == "说明":
                o["desc"].append(smart(rest))
                cur = None
            else:
                cur = [re.sub(r"(\D)(\d)", r"\1 \2", k), smart(rest), [], []]
                o["more"].append(cur)
            continue
        if "｜" in x:  # 表格行：跟在说明后面就原位插进说明里（「一类形容词……如下表：」紧接着表）
            row = [smart(c.strip()) for c in x.split("｜")]
            if cur:
                cur[3].append(row)
            elif o["desc"] and not o["ex"]:
                if isinstance(o["desc"][-1], dict):
                    o["desc"][-1]["tb"].append(row)
                else:
                    o["desc"].append({"tb": [row]})
            else:
                o["table"].append(row)
            continue
        if re.match(r"^\s*[☆★➜→]", x) or (KANA.search(RUBY.sub(r"\1", x)) and re.search(r"\s[/／]\s*[\u4e00-\u9fff“]", x)):
            e = example(x)
            if e:
                (cur[2] if cur else o["ex"]).append(e)
                continue
        if cur:
            cur[1] += "\n" + smart(x)
        else:
            o["desc"].append(smart(x))
    return o


def yf2():
    days, cur, pt, inq = [], None, None, False
    for p, bl in pages("gk-yf2"):
        for b in bl:
            x, t = str(b["x"]).strip(), b.get("t")
            if "参考答案" in x and t == "h":
                return days
            md = re.match(r"^\s*第\s*(\d+)\s*天\s*(.*)$", x)
            if t == "h" and md and p > 12:
                cur = {"n": int(md.group(1)), "t": md.group(2).strip(), "intro": [], "pts": [], "p": p}
                days.append(cur)
                pt, inq = None, False
                continue
            if cur is None:
                continue
            if "历年真题" in x and t == "h":
                inq = True
                continue
            if inq:
                continue
            mp = PT.match(x)
            if t == "h" and mp:
                fm = (mp.group(2) or mp.group(4)).strip()
                pt = {"n": int(mp.group(1) or mp.group(3)), "form": smart(fm), "fj": 1 if is_ja(fm) else 0, "lines": [], "p": p}
                cur["pts"].append(pt)
                continue
            if t == "h" and re.match(r"^\s*[一二三四五六七八九十]+\s", x):
                pt = {"n": x.split()[0], "form": x.split(None, 1)[1] if len(x.split()) > 1 else x, "lines": [], "p": p}
                cur["pts"].append(pt)
                continue
            if pt is None:
                cur["intro"].append(x)
            else:
                pt["lines"].append(x)
    return days


def yf1():
    maps, pats, table, sec, pt = [], [], [], None, None
    for p, bl in pages("gk-yf1"):
        if p >= 121:
            break
        for b in bl:
            x, t = str(b["x"]).strip(), b.get("t")
            if 12 < p < 59:
                if t == "h" and re.match(r"^\s*[一二三四五六七八九十]+\s*\S", x):
                    m = re.match(r"^\s*([一二三四五六七八九十]+)\s*(.+?)思维导图\s*\d*\s*(.*)$", x)
                    sec = {"n": len(maps) + 1, "t": x, "cat": m.group(2).strip() if m else "", "sub": m.group(3).strip() if m else x, "lines": [], "p": p}
                    maps.append(sec)
                elif sec:
                    sec["lines"].append(x)
            elif 59 < p < 105:
                mp = re.match(r"^\s*(\d{1,3})\s+(.+)$", x)
                if t == "h" and mp:
                    form = mp.group(2)
                    mm = re.match(r"^(.*?)\s*((?:“[^”]+”\s*)+)$", form)
                    pt = {"n": int(mp.group(1)), "form": smart(mm.group(1) if mm else form), "mean": re.sub(r"[“”]", "", mm.group(2)).split() if mm else [], "lines": [], "p": p}
                    pats.append(pt)
                elif pt and t != "h":
                    pt["lines"].append(x)
            elif 104 < p < 121:
                if "｜" in x and not x.startswith("序号"):
                    c = [y.strip() for y in x.split("｜")]
                    if len(c) >= 5 and c[0].isdigit():
                        e = example(c[4])
                        table.append({"n": int(c[0]), "form": smart(c[1].lstrip("★")), "star": c[1].startswith("★"), "conn": RUBY.sub(r"\1", c[2]), "mean": c[3], "ex": e})
    for s in maps:
        items, cur = [], None
        for x in s["lines"]:
            if re.match(r"^\s*(重点提示|基础|易混|核心)", x) and len(x) < 30 and not KANA.search(x[4:]):
                items.append({"h": x})
                continue
            if KANA.search(RUBY.sub(r"\1", x)) and len(RUBY.sub(r"\1", x)) <= 8 and "➜" not in x:
                items.append({"h": smart(x)})  # 分支标题（单个语法词，如 は、が）
                continue
            if "➜" in x:
                a, *rest = x.split("➜")
                e = [y for y in (example(r) for r in rest) if y]
                if a.strip(" ｜") or e:
                    items.append({"x": smart(a.strip(" ｜")), "ex": e})
            else:
                items.append({"x": smart(x)})
        s["items"] = items
        del s["lines"]
    for q in pats:
        q.update(body(q.pop("lines")))
    return maps, pats, table


def main():
    days = yf2()
    for d in days:
        for q in d["pts"]:
            q.update(body(q.pop("lines")))
    maps, pats, table = yf1()
    for q in [q for d in days for q in d["pts"]] + pats:
        add_blanks(q["form"], q["ex"])
        for m in q["more"]:
            add_blanks(q["form"], m[2])
    for r in table:
        if r["ex"]:
            add_blanks(r["form"], [r["ex"]])
    nb = sum(1 for q in [q for d in days for q in d["pts"]] + pats for e in q["ex"] + [y for m in q["more"] for y in m[2]] if "b" in e) + sum(1 for r in table if r["ex"] and "b" in r["ex"])
    print("句型辨认题（例句挖空）", nb)
    out = {"yf2": days, "yf1": {"maps": maps, "pats": pats, "table": table}}
    js = "/* 自动生成：tools/build_gkgrammar.py。内容出自《30 天搞定高考日语语法》《高考日语语法思维导图全解》（扫描页视觉转写） */\nJ.GKG = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(os.path.join(ROOT, "site", "data", "gkgrammar.js"), "w", encoding="utf-8").write(js)
    json.dump(TTS, open(os.path.join(ROOT, "work", "tts", "gkgrammar.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("30天：", len(days), "天", sum(len(d["pts"]) for d in days), "个语法点", sum(nex(q) for d in days for q in d["pts"]), "个例句")
    print("思维导图：", len(maps), "张", sum(len(s["items"]) for s in maps), "条；句型详解", len(pats), "个", sum(nex(q) for q in pats), "个例句；句型汇总表", len(table), "条")
    print("朗读", len(TTS), "KB", len(js) // 1024)


if __name__ == "__main__":
    main()
