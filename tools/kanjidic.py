"""KANJIDIC2（EDRDG，CC BY-SA 4.0）读取 + 「这个假名是不是这个汉字词的合理读法」检查。
load() -> {字: {"on": [...], "kun": [...], "py": [...], "sc": 笔画, "g": 年级, "f": 频度, "j": JLPT, "en": [...]}}
plausible(写法, 假名) -> True/False：按每个汉字的音读/训读（含连浊、促音化、々）逐字对齐
"""
import gzip
import os
import re
import xml.etree.ElementTree as ET
from functools import lru_cache

F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "work", "vendor", "kanjidic2.xml.gz")
hira = lambda s: "".join(chr(ord(c) - 0x60) if "\u30a1" <= c <= "\u30f6" else c for c in s)  # noqa: E731
_D = None


def load():
    global _D
    if _D is None:
        _D = {}
        root = ET.parse(gzip.open(F)).getroot()
        for ch in root.iter("character"):
            lit = ch.findtext("literal")
            rec = {"on": [], "kun": [], "py": [], "en": [], "nanori": []}
            m = ch.find("misc")
            if m is not None:
                rec["sc"] = int(m.findtext("stroke_count") or 0)
                g, f, j = m.findtext("grade"), m.findtext("freq"), m.findtext("jlpt")
                rec.update({k: int(v) for k, v in (("g", g), ("f", f), ("j", j)) if v})
            for r in ch.iter("reading"):
                t = r.get("r_type")
                if t == "ja_on":
                    rec["on"].append(r.text)
                elif t == "ja_kun":
                    rec["kun"].append(r.text)
                elif t == "pinyin":
                    rec["py"].append(r.text)
            for mm in ch.iter("meaning"):
                if not mm.get("m_lang"):
                    rec["en"].append(mm.text)
            for n in ch.iter("nanori"):
                rec["nanori"].append(n.text)
            _D[lit] = rec
    return _D


RENDAKU = {"か": "が", "き": "ぎ", "く": "ぐ", "け": "げ", "こ": "ご", "さ": "ざ", "し": "じ", "す": "ず", "せ": "ぜ", "そ": "ぞ", "た": "だ", "ち": "ぢじ", "つ": "づず", "て": "で", "と": "ど",
           "は": "ばぱ", "ひ": "びぴ", "ふ": "ぶぷ", "へ": "べぺ", "ほ": "ぼぽ"}
JUKU = {"明日": ["あした", "あす"], "今日": ["きょう"], "昨日": ["きのう"], "大人": ["おとな"], "一人": ["ひとり"], "二人": ["ふたり"], "一日": ["ついたち"], "二日": ["ふつか"], "二十歳": ["はたち"], "眼鏡": ["めがね"],
        "時計": ["とけい"], "部屋": ["へや"], "下手": ["へた"], "上手": ["じょうず"], "果物": ["くだもの"], "土産": ["みやげ"], "今朝": ["けさ"], "今年": ["ことし"], "景色": ["けしき"], "浴衣": ["ゆかた"], "七夕": ["たなばた"],
        "風邪": ["かぜ"], "真面目": ["まじめ"], "博士": ["はかせ"], "迷子": ["まいご"], "紅葉": ["もみじ"], "梅雨": ["つゆ"], "吹雪": ["ふぶき"], "息子": ["むすこ"], "一昨日": ["おととい"], "一昨年": ["おととし"],
        "八百屋": ["やおや"], "お巡りさん": ["おまわりさん"], "相撲": ["すもう"], "竹刀": ["しない"], "田舎": ["いなか"], "芝生": ["しばふ"], "清水": ["しみず"], "日和": ["ひより"], "雪崩": ["なだれ"], "為替": ["かわせ"],
        "笑顔": ["えがお"], "心地": ["ここち"], "小豆": ["あずき"], "大和": ["やまと"], "海苔": ["のり"], "百合": ["ゆり"], "眼差し": ["まなざし"], "仲人": ["なこうど"], "叔父": ["おじ"], "伯父": ["おじ"], "叔母": ["おば"], "伯母": ["おば"],
        "姉さん": ["ねえさん"], "兄さん": ["にいさん"], "母さん": ["かあさん"], "父さん": ["とうさん"], "一つ": ["ひとつ"], "二つ": ["ふたつ"], "二十日": ["はつか"], "何人": ["なんにん"], "日本": ["にほん", "にっぽん"], "日本語": ["にほんご"],
        "日本人": ["にほんじん"], "下さい": ["ください"], "大勢": ["おおぜい"], "手伝う": ["てつだう"], "最寄り": ["もより"], "時雨": ["しぐれ"], "五月雨": ["さみだれ"], "足袋": ["たび"], "草履": ["ぞうり"], "団扇": ["うちわ"],
        "蚊帳": ["かや"], "老舗": ["しにせ"], "山車": ["だし"], "神楽": ["かぐら"], "紅葉狩り": ["もみじがり"], "お母さん": ["おかあさん"], "お父さん": ["おとうさん"], "お姉さん": ["おねえさん"], "お兄さん": ["おにいさん"], "一体": ["いったい"]}


def variants(k, first, last):
    d = load().get(k)
    out = set()
    if not d:
        return out
    for r in d["on"]:
        out.add(hira(r))
    for r in d["kun"] + d["nanori"]:
        r = r.replace("-", "")
        base = r.split(".")[0]
        out.add(base)
        out.add(r.replace(".", ""))
    more = set()
    for r in out:
        if not first and r and r[0] in RENDAKU:
            for c in RENDAKU[r[0]]:
                more.add(c + r[1:])
        if not last and len(r) >= 2 and r[-1] in "つくちき":
            more.add(r[:-1] + "っ")
    return {x for x in out | more if x}


@lru_cache(maxsize=None)
def plausible(ja, kana):
    ja = ja.replace("〜", "").replace("～", "")
    kana = hira(kana).replace("〜", "").replace("～", "").replace("・", "")
    if hira(ja) == kana:
        return True
    for j, ks in JUKU.items():
        if j in ja:
            for kk in ks:
                a = ja.index(j)
                if a == 0 and kana.startswith(kk) and plausible(ja[len(j):], kana[len(kk):]) if ja[len(j):] else (a == 0 and kana == kk):
                    return True
    return _align(ja, kana, 0)


def _align(ja, kana, i, prev=""):
    if not ja:
        return kana == ""
    c = ja[0]
    if c == "々" and prev:
        rest = ja[1:]
        for v in variants(prev, False, not rest):
            if kana.startswith(v) and _align(rest, kana[len(v):], i + 1, prev):
                return True
        return False
    if not re.match(r"[\u3400-\u9fff]", c):
        h = hira(c)
        return kana.startswith(h) and _align(ja[1:], kana[1:], i + 1, c) or (c in "ーｰ" and _align(ja[1:], kana, i + 1, c))
    for v in sorted(variants(c, i == 0, len(ja) == 1), key=len, reverse=True):
        if kana.startswith(v) and _align(ja[1:], kana[len(v):], i + 1, c):
            return True
    return False
