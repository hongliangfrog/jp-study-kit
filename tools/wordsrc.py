"""各册词汇的读取器：把不同来源（文字层、视觉转写、网上文字版）统一成
{ja 写法, kana 假名, acc 声调, pos 词性原文, zh 中文, l 课, star 课标词, p PDF 页}
"""
import glob
import json
import os
import re
from collections import defaultdict

from books import ROOT

CIRC = {c: str(i) for i, c in enumerate("⓪①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮")}
CIRC.update({"⑩": "10"})


def norm_acc(a):
    a = str(a or "").strip()
    for c, d in CIRC.items():
        a = a.replace(c, d + ",")
    nums = re.findall(r"\d+", a)
    return ",".join(dict.fromkeys(nums))


def clean(s):
    s = str(s or "").replace("\u3000", " ").strip()
    s = re.sub(r"^[（(]\s*|\s*[)）]$", "", s) if s.count("(") + s.count("（") <= 1 else s
    return re.sub(r"\s+", " ", s).strip()


def strip_kana(k):
    k = re.sub(r"[⓪①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮*＊\s]", "", str(k or ""))
    return k.replace("·", "・")


# ---------- 高中必修（文字层，表格按列） ----------
def from_g(bid):
    sp = json.load(open(os.path.join(ROOT, "work", "text", f"{bid}.spans.json"), encoding="utf-8"))
    pages = defaultdict(list)
    for s in sp:
        pages[s[0]].append(s)
    start = next(p for p, ss in sorted(pages.items()) if any(re.sub(r"\s", "", s[6]) == "词汇表" and s[5] >= 15 for s in ss))
    end = next(p for p, ss in sorted(pages.items()) if p > start and any("日中汉字对照表" in re.sub(r"\s", "", s[6]) for s in ss))
    RX = re.compile(r"^(\*)?\s*([\u3040-\u30ffー・～〜]+)\s*([⓪①②③④⑤⑥⑦⑧⑨⑩\s/,，-]*)\s*(?:\[\s*([^\]]+?)\s*\])?\s*(?:\(\s*([^)]+?)\s*\))?\s*(.+?)\s+(\d{1,2}(?:\s*[,，]\s*\d{1,2})*)$")
    out, proper = [], False
    for p in range(start, end):
        rows = defaultdict(list)
        for s in pages[p]:
            if s[2] > 90 or s[5] < 9.5:
                continue
            rows[round(s[2] / 0.8)].append(s)
        for key in sorted(rows):
            ss = sorted(rows[key], key=lambda s: s[1])
            line = " ".join(x[6].strip() for x in ss).strip()
            line = re.sub(r"\s+", " ", line)
            if "专有名词" in line:
                proper = True
            m = RX.match(line)
            if not m:
                if out and ss[0][1] > 60 and not re.search(r"\d$", line):
                    out[-1]["zh"] += line.strip()
                continue
            star, kana, acc, kanji, pos, zh, les = m.groups()
            out.append({"ja": (kanji or "").strip(), "kana": strip_kana(kana), "acc": norm_acc(acc), "pos": (pos or ("专" if proper else "")).replace(" ", ""),
                        "zh": zh.strip(), "l": re.sub(r"\s", "", les), "star": bool(star), "p": p})
    return out


# ---------- 初中（视觉转写的书末词汇表） ----------
def from_vision_vocab(bid):
    out = []
    for f in sorted(glob.glob(os.path.join(ROOT, "work", "vision", bid, "v1", "p*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        if d["kind"] != "vocab":
            continue
        for r in d["data"].get("rows", []):
            kana = strip_kana(r.get("kana"))
            if not kana:
                continue
            out.append({"ja": clean(r.get("kanji", "")).strip("【】［］[]"), "kana": kana, "acc": norm_acc(r.get("acc")), "pos": clean(r.get("pos", "")).replace(" ", ""),
                        "zh": str(r.get("zh", "")).strip(), "l": str(r.get("ref", "")).strip(), "star": bool(r.get("star")), "p": d["page"]})
    return out


# ---------- 单词日冲关（文字层：每个汉字上面有注音小字，两栏，每栏 15 词） ----------
def from_dc1():
    sp = json.load(open(os.path.join(ROOT, "work", "text", "dc1.spans.json"), encoding="utf-8"))
    pages = defaultdict(list)
    for s in sp:
        pages[s[0]].append(s)
    out = []
    for p in sorted(pages):
        ss = pages[p]
        tl = next((s for s in ss if "单词冲关" in s[6]), None)
        title = "".join(s[6] for s in sorted(ss, key=lambda s: s[1]) if tl and abs(s[2] - tl[2]) < 1.2).strip() if tl else f"第{p}天"
        hz = sorted(s[1] for s in ss if s[6].strip() == "汉语意思")
        for ci, (x0, x1) in enumerate(((0, 48), (48, 100))):
            zx = (hz[ci] if len(hz) > ci else x0 + 23) - 3.5
            col = [s for s in ss if x0 <= s[1] < x1 and 10 < s[2] < 72]
            nums = sorted([s for s in col if re.fullmatch(r"\d{1,2}", s[6].strip()) and s[5] > 10 and s[1] < x0 + 6], key=lambda s: s[2])
            for i, n in enumerate(nums):
                y0 = n[2] - 1.0
                y1 = nums[i + 1][2] - 1.0 if i + 1 < len(nums) else n[4] + 2.2
                cell = [s for s in col if y0 <= s[2] < y1 and s is not n]
                big = sorted([s for s in cell if s[5] > 9 and s[1] < zx], key=lambda s: s[1])
                small = sorted([s for s in cell if s[5] <= 7 and s[1] < zx], key=lambda s: s[1])
                zh = "".join(s[6] for s in sorted([s for s in cell if s[5] > 9 and zx <= s[1] < zx + 13], key=lambda s: s[1]))
                ja, kana = "", ""
                for b in big:  # 每个大字配上它正上方的注音；送假名（汉字后面的假名）照抄
                    ja += b[6]
                    over = [s for s in small if s[1] < b[3] - 0.3 and s[3] > b[1] + 0.3]
                    if over:
                        m = re.match(r"^([\u3040-\u30ff]*)([^\u3040-\u30ff]+)([\u3040-\u30ffー]*)$", b[6])
                        pre, suf = (m.group(1), m.group(3)) if m else ("", "")
                        kana += pre + "".join(s[6] for s in over) + suf
                    else:
                        kana += b[6]
                    small = [s for s in small if s not in over]
                kana += "".join(s[6] for s in small)
                if ja:
                    out.append({"ja": ja.strip(), "kana": strip_kana(kana), "acc": "", "pos": "", "zh": zh.strip(), "l": str(p), "lt": title, "star": False, "p": p})
    return out


# ---------- 高频动词（文字层：序号 汉字 读音 中文） ----------
def from_dc2():
    """每页按表头定列（有的页左右两张表）；以序号为行锚点"""
    sp = json.load(open(os.path.join(ROOT, "work", "text", "dc2.spans.json"), encoding="utf-8"))
    pages = defaultdict(list)
    for s in sp:
        pages[s[0]].append(s)
    out, title = [], ""
    for p in sorted(pages):
        ss = pages[p]
        t = next((x[6] for x in ss if "综合练习" in x[6] or "单词冲关" in x[6]), None)
        title = t.strip() if t else title
        heads = sorted([x for x in ss if x[6].strip() in ("序号", "序")], key=lambda x: x[1])
        starts = [h[1] for h in heads if h[6].strip() in ("序号", "序")]
        starts = sorted(set(round(x) for x in starts)) or [0]
        bounds = [(st - 3, (starts[i + 1] - 3) if i + 1 < len(starts) else 101) for i, st in enumerate(starts)]
        for x0, x1 in bounds:
            hs = {x[6].strip(): x[1] for x in ss if x0 <= x[1] < x1 and x[6].strip() in ("日语汉字", "读音", "汉语意思", "抄写")}
            if "读音" not in hs:
                continue
            jx, kx, cx, zx = hs.get("日语汉字", x0 + 6), hs["读音"], hs.get("抄写", hs["读音"] + 14), hs.get("汉语意思", x1 - 20)
            nums = [x for x in ss if x0 <= x[1] < jx - 1 and re.fullmatch(r"\d{1,3}", x[6].strip())]
            for n in nums:
                row = sorted([x for x in ss if abs(x[2] - n[2]) < 1.4 and x is not n and x0 <= x[1] < x1], key=lambda x: x[1])
                mid = lambda x: (x[1] + x[3]) / 2  # noqa: E731
                ja = "".join(x[6].strip() for x in row if mid(x) < (jx + kx) / 2 + 2)
                kana = "".join(x[6].strip() for x in row if (jx + kx) / 2 + 2 <= mid(x) < cx)
                zh = "".join(x[6].strip() for x in row if mid(x) >= zx - 6)
                if ja:
                    out.append({"ja": ja, "kana": kana, "acc": "", "pos": "", "zh": zh, "l": title or str(p), "star": False, "p": p})
    return out


# ---------- 标日（网上文字版：EatleNew 有声调，Rabbit-Hu 有词性；之后用扫描原书核对） ----------
CN = {c: i for i, c in enumerate("零一二三四五六七八九")}


def cn_num(s):
    s = s.replace("第", "").replace("课", "").replace("課", "")
    if s.isdigit():
        return int(s)
    if "十" in s:
        a, b = s.split("十")
        return (CN.get(a, 1) if a else 1) * 10 + (CN.get(b, 0) if b else 0)
    return CN.get(s, 0)


def decode_acc(kana, code):
    """EatleNew 的高音区间（按字符下标，含两端）→ 声调数字"""
    code = str(code or "").strip()
    if not code:
        return ""
    ab = [int(x) for x in code.split(",") if x.strip().isdigit()]
    if len(ab) == 1:
        return "0"
    if len(ab) != 2:
        return ""
    sub = kana[: ab[1] + 1]
    return str(len(re.sub(r"[ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ]", "", sub)))


def from_bj(level):
    """level: 1 初级上 2 初级下 3 中级上 4 中级下"""
    f = {1: "word", 2: "word1", 3: "word2", 4: "word3"}[level]
    d = json.load(open(os.path.join(ROOT, "work", "online", "eatlenew", f + ".json"), encoding="utf-8"))
    pos_map = {}
    if level <= 2:
        for i in range(1, 49):
            fp = os.path.join(ROOT, "work", "online", "vocab-helper", f"Lesson{i}.txt")
            if os.path.exists(fp):
                for line in open(fp, encoding="utf-8"):
                    x = line.strip().split("|")
                    if len(x) == 4:
                        pos_map[(x[2], x[1])] = (x[3], x[0], i)
    out = []
    if level <= 2:
        acc = {}
        for les in d:
            for row in les["data"]:
                if len(row) >= 3:
                    m = re.match(r"^(.*?)(?:\((.*)\))?$", row[0].strip())
                    acc[m.group(1).strip()] = decode_acc(m.group(1).strip(), row[2])
        rng = range(1, 25) if level == 1 else range(25, 49)
        for i in rng:
            fp = os.path.join(ROOT, "work", "online", "vocab-helper", f"Lesson{i}.txt")
            for line in open(fp, encoding="utf-8"):
                x = line.strip().split("|")
                if len(x) != 4:
                    continue
                zh, kana, ja, pos = x
                out.append({"ja": ja or kana, "kana": kana, "acc": acc.get(kana, ""), "pos": pos, "zh": zh, "l": str(i), "star": False, "p": None, "src": "online"})
        return out
    for les in d:
        ln = cn_num(les["title"])
        for row in les["data"]:
            if len(row) < 2:
                continue
            m = re.match(r"^(.*?)(?:\((.*)\))?$", row[0].strip())
            kana, ja = m.group(1).strip(), (m.group(2) or "").strip()
            if re.search(r"[～〜]", kana) and not re.search(r"[～〜]", ja):
                kana, ja = ja, kana
            if re.search(r"[～〜]", ja) and not re.search(r"[～〜]", kana):
                ja = kana
            pz = pos_map.get((ja or kana, kana))
            out.append({"ja": ja or kana, "kana": kana, "acc": decode_acc(kana, row[2] if len(row) > 2 else ""), "pos": pz[0] if pz else "",
                        "zh": row[1], "l": str(ln), "star": False, "p": None, "src": "online"})
    return out
