"""单词数据：把各册词汇统一、去重、编号、标动词/形容词类别，用 UniDic 校对读音，生成网页数据和朗读任务。
用法：tools/.venv/bin/python tools/build_words.py
输出：site/data/words-{书号}.js   J.WORDS[书号] = [[id, 写法, 假名, 声调, 词性, 中文, 课, 类别, 课标词, 页], ...]
      work/audit/words-{书号}.json（读音和词典对不上的，供人工看）、work/tts/words.json
知识点 id 跨书共用：同一个词在不同课本里是同一个知识点（"w:写法/假名"），复习记录合在一起。
"""
import json
import os
import re
import sys

import fugashi

from kanjidic import plausible

sys.path.insert(0, os.path.dirname(__file__))
import wordsrc as W  # noqa: E402
from books import ROOT  # noqa: E402

TAG = fugashi.Tagger()
SRC = {
    "c8n": lambda: W.from_vision_vocab("c8n"), "c9": lambda: W.from_vision_vocab("c9v"),
    "g1": lambda: W.from_g("g1"), "g2": lambda: W.from_g("g2"),
    "dc1": W.from_dc1, "dc2": W.from_dc2,
    "bj1": lambda: W.from_bj(1), "bj2": lambda: W.from_bj(2), "bj3": lambda: W.from_bj(3), "bj4": lambda: W.from_bj(4),
}
hira = lambda s: "".join(chr(ord(c) - 0x60) if "\u30a1" <= c <= "\u30f6" else c for c in s)  # noqa: E731


# 人工核对后改正的词条（来源：对照 PDF 原页）
FIX = {("dc1", "椅", "いす"): ("椅子", "いす"), ("dc1", "ウーロン茶", "ウーロンうーろんちゃ"): ("ウーロン茶", "ウーロンちゃ"),
       ("c8n", "順番", "じゅんばんん"): ("順番", "じゅんばん")}


I2U = dict(zip("いきぎしちにひびみり", "うくぐすつぬふぶむる"))


def masu_to_dict(ja, kana, c):
    """ます形 → 辞书形（按课本标的动词类别）；还原后用 UniDic 确认是动词"""
    if c == "v3s":
        d = (ja[:-3] + "する", kana[:-3] + "する") if kana.endswith("します") else None
    elif c == "v3k":
        d = (ja[:-2] + "る", "くる") if kana.endswith("きます") else None
        if d and not d[0].endswith("来る"):
            d = (ja[:-3] + "くる", kana[:-3] + "くる")
    elif c == "v2":
        d = (ja[:-2] + "る", kana[:-2] + "る")
    else:
        last = kana[-3]
        if last not in I2U:
            return None
        u = I2U[last]
        d = (ja[:-3] + u if ja.endswith(kana[-3:]) else ja[:-2] if False else ja[:-3] + u, kana[:-3] + u)
        if not ja.endswith(kana[-3:]):
            # 写法里 ます 前面是汉字（如「行きます」写作「行きます」就没问题；极少见）
            return None
    if not d:
        return None
    toks = list(TAG(d[0]))
    if not toks or getattr(toks[-1].feature, "pos1", "") != "動詞":
        return None
    return d


def edit(a, b):
    """编辑距离"""
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            prev, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, prev + (x != y))
    return d[-1]


def wclass(pos, ja, kana):
    p = pos or ""
    if re.search(r"动\s*1|动1|一类动|五段", p):
        return "v1"
    if re.search(r"动\s*2|动2|二类动|一段", p):
        return "v2"
    if re.search(r"动\s*3|动3|三类动", p):
        if re.search(r"(する|来る|くる)$", ja or kana):
            return "v3k" if re.search(r"(来る|くる)$", ja or kana) and not (ja or kana).endswith("する") else "v3s"
        return "n3"  # 名词 + する 成为三类动词（例：勉強）
    if re.search(r"形\s*1|形1|一类形|イ形", p):
        return "a1"
    if re.search(r"形\s*2|形2|二类形|ナ形", p):
        return "a2"
    if p in ("动", "动词") and re.search(r"[うくぐすつぬぶむる]$", kana):
        return "v?"
    return ""


def unidic_reading(text):
    out = []
    for t in TAG(text):
        k = t.feature.kana if getattr(t.feature, "kana", None) and t.feature.kana != "*" else t.surface
        out.append(hira(k))
    return "".join(out)


def unidic_class(ja):
    """用 UniDic 判动词类别：五段→v1，上一段/下一段→v2，カ行変格→v3k，サ行変格→v3s"""
    toks = list(TAG(ja))
    if not toks:
        return ""
    t = toks[-1]
    ct = getattr(t.feature, "cType", "") or ""
    if ct.startswith("五段"):
        return "v1"
    if "一段" in ct:
        return "v2"
    if ct.startswith("カ行変格"):
        return "v3k"
    if ct.startswith("サ行変格"):
        return "v3s"
    return ""


ZH = {}


def fill_zh(w):
    """缺中文的词：用别的课本里同一个词的释义补上（补不上就不收）"""
    z = ZH.get(w[0])
    if z:
        w[5] = z
        return True
    return False


def main():
    os.makedirs(os.path.join(ROOT, "work", "audit"), exist_ok=True)
    for b2, f2 in SRC.items():  # 先收集全部释义
        for r in f2():
            k = f"w:{(r['ja'] or r['kana']).strip()}/{hira(r['kana'].strip())}"
            if r.get("zh", "").strip():
                ZH.setdefault(k, r["zh"].strip())
    tts, summary = [], {}
    for bid, f in SRC.items():
        rows = f()
        seen, out, audit = set(), [], []
        for r in rows:
            ja, kana = r["ja"].strip(), r["kana"].strip()
            if not kana or not r.get("zh") and bid not in ("dc1",):
                continue
            ja = ja or kana
            ja, kana = FIX.get((bid, ja, kana), (ja, kana))
            key = (ja, kana, r.get("l"))
            if key in seen:
                continue
            seen.add(key)
            c = wclass(r.get("pos"), ja, kana)
            if c in ("v?", "v1", "v2") and re.search(r"[\u3400-\u9fff]", ja):
                u = unidic_class(ja)
                if c == "v?" and u:
                    c = u
                elif u and c != u and c in ("v1", "v2"):
                    audit.append({"type": "类别", "ja": ja, "kana": kana, "book": c, "unidic": u})
            elif c == "v?":
                c = ""
            if not c and re.search(r"[うくぐすつぬぶむる]$", kana) and re.search(r"[\u3400-\u9fff]", ja):
                toks = list(TAG(ja))
                if toks and getattr(toks[-1].feature, "pos1", "") == "動詞" and len(toks) <= 2:
                    c = unidic_class(ja)
            if re.search(r"[\u3400-\u9fff]", ja) and not re.search(r"[～〜・]", ja):
                ur = unidic_reading(ja)
                if hira(ur) != hira(kana).replace("・", "") and not plausible(ja, kana):
                    fix = None
                    if plausible(ja, ur) and not re.search(r"[a-zA-Z0-9０-９/]", ja) and (edit(hira(kana), ur) <= max(2, len(ur) // 3) or bid in ("dc1", "dc2")):
                        fix = ur  # 来源里的假名有缺字/多字，词典读音和每个汉字的读法都对得上 → 用词典读音
                    audit.append({"type": "读音", "ja": ja, "kana": kana, "unidic": ur, "l": r.get("l"), "zh": r.get("zh"), "fix": fix or ("删除" if r.get("src") == "online" else "保留")})
                    if fix:
                        kana = fix
                    elif r.get("src") == "online":
                        continue  # 网上文字版对不上的词条宁缺毋滥
            dict_form = masu_to_dict(ja, kana, c) if c in ("v1", "v2", "v3k", "v3s") and kana.endswith("ます") else None
            if c in ("v1", "v2", "v3k", "v3s") and kana.endswith("ます") and not dict_form:
                c = ""  # 无法还原原形的 ます 形词条不进变形机
            wid = f"w:{dict_form[0]}/{hira(dict_form[1])}" if dict_form else f"w:{ja}/{hira(kana)}"
            rec = [wid, ja, kana, r.get("acc", ""), r.get("pos", ""), r.get("zh", ""), r.get("l", ""), c, 1 if r.get("star") else 0, r.get("p") or 0]
            if dict_form:
                rec.append(list(dict_form))  # 课本按 ます 形列词（标日），这里附上辞书形给变形机用
            out.append(rec)
            tts.append([ja if re.search(r"[\u3400-\u9fff]", ja) else kana, "N"])
        out = [w for w in out if w[5].strip() or fill_zh(w)]
        js = f"/* 自动生成：tools/build_words.py · {bid} · {len(out)} 词 */\n(J.WORDS = J.WORDS || {{}})[{json.dumps(bid)}] = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
        open(os.path.join(ROOT, "site", "data", f"words-{bid}.js"), "w", encoding="utf-8").write(js)
        json.dump(audit, open(os.path.join(ROOT, "work", "audit", f"words-{bid}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        summary[bid] = (len(out), len(audit))
        print(f"{bid}: {len(out)} 词，待核对 {len(audit)}（读音 {sum(a['type'] == '读音' for a in audit)}，类别 {sum(a['type'] == '类别' for a in audit)}）")
    json.dump(tts, open(os.path.join(ROOT, "work", "tts", "words.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("朗读任务", len(tts))


if __name__ == "__main__":
    main()
