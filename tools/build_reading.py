"""分级小故事：大模型按「只用这一级学过的词」写短文，程序用 UniDic 分词算已学词覆盖率（≥95% 才收，Hu & Nation 2000），
不达标就把生词列给它重写；再配注音、AI 参考译文、理解题（答案依据的原句必须在文中一字不差找到）、朗读。
用法：tools/.venv/bin/python tools/build_reading.py      输出：site/data/reading.js、work/tts/reading.json、work/audit/reading.json
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402
from build_lessons import sentences  # noqa: E402
from furigana import TAG, furi  # noqa: E402
from llm import ask_json  # noqa: E402
from translate import translate  # noqa: E402

LEVELS = [
    ("L1", "入门", ["bj1"], 160, ["自我介绍和家人", "我的一天", "去便利店"]),
    ("L2", "初中八年级", ["bj1", "c8n"], 230, ["暑假的回忆", "社团活动", "喜欢的食物"]),
    ("L3", "初中九年级", ["bj1", "bj2", "c8n", "c9"], 280, ["给老师的感谢信", "寄宿家庭的一周", "剪纸"]),
    ("L4", "高中必修", ["bj1", "bj2", "c8n", "c9", "g1", "g2"], 330, ["志愿者活动", "健康的生活习惯", "城市里的垃圾分类"]),
]
BASIC = set("私 あなた 彼 彼女 これ それ あれ どれ ここ そこ あそこ どこ この その あの どの ある いる する なる 行く 来る 言う 思う 見る 人 日 今日 何 こと もの 時 とき 中 上 下 前 後 年 月 今 毎日 とても たくさん もう まだ そして でも から ので 方 さん 君 よい いい 一 二 三 四 五 六 七 八 九 十 百 千 万 円 時間 分".split())
CONTENT = {"名詞", "動詞", "形容詞", "形状詞", "副詞", "連体詞", "感動詞", "接続詞", "代名詞"}


def known(books):
    s = set(BASIC)
    for b in books:
        t = open(os.path.join(ROOT, "site", "data", f"words-{b}.js"), encoding="utf-8").read()
        for w in json.loads(t[t.index("] = ") + 4:].rstrip().rstrip(";")):
            for form in (w[1], w[2]) + ((tuple(w[10]) if len(w) > 10 else ())):
                for tk in TAG(form):
                    s.add(tk.feature.lemma or tk.surface)
                    s.add(tk.surface)
    return s


def coverage(text, K):
    toks, unk = 0, []
    for tk in TAG(text):
        f = tk.feature
        if f.pos1 not in CONTENT or f.pos2 in ("固有名詞", "数詞") or re.fullmatch(r"[0-9０-９]+", tk.surface):
            continue
        toks += 1
        if (f.lemma or "") not in K and tk.surface not in K:
            unk.append(tk.surface)
    return (1 - len(unk) / max(1, toks)), unk


SYS = "你是给中国中学生写日语分级读物的作者。只输出 JSON。"


def write(level, topic, chars, K, unk_hint=None, prev=None):
    if prev:
        p = f"下面这篇日语短文里有学生没学过的词：{'、'.join(sorted(set(unk_hint))[:40])}。请把这些词换成更简单、更常见的说法（或删掉相关内容），其余尽量不变。\n短文：{prev}\n输出 JSON：{{\"title\": \"日文标题\", \"text\": \"正文\"}}"
    else:
        p = (f"写一篇日语短文，读者是学了「{level}」水平的中国学生。主题：{topic}。长度约 {chars} 个字符，です・ます体，句子短，"
             f"只用最常见的初级词汇和简单句型（ます形、て形、たい、から、が好きです、と思います 这一类），不要用生僻汉字和复杂敬语。内容要真实、积极、有一点小情节或小发现。"
             f"\n输出 JSON：{{\"title\": \"日文标题\", \"text\": \"正文（不要分段编号）\"}}")
    return ask_json(p, system=SYS, max_tokens=1500, temperature=0.7)


def questions(text):
    p = (f"给这篇日语短文出 3 道理解选择题（题干和选项用日语，简单），每题 4 个选项只有一个正确，并给出能证明答案的原文句子（必须一字不差抄自原文）。"
         f"\n短文：{text}\n输出 JSON 数组：[{{\"q\": \"题干\", \"o\": [\"A\", \"B\", \"C\", \"D\"], \"a\": 正确选项的下标0-3, \"ev\": \"原文句子\"}}]")
    out = ask_json(p, system="只输出 JSON。", max_tokens=1500, temperature=0.3)
    return [q for q in out if isinstance(q, dict) and q.get("ev") and q["ev"].strip("。") in text and len(q.get("o", [])) == 4 and q.get("a") in (0, 1, 2, 3)]


def main():
    out, tts, audit = [], [], []
    cache_f = os.path.join(ROOT, "work", "reading_cache.json")
    cache = json.load(open(cache_f, encoding="utf-8")) if os.path.exists(cache_f) else {}
    for lid, lname, books, chars, topics in LEVELS:
        K = known(books)
        for topic in topics:
            key = f"{lid}:{topic}"
            if key not in cache:
                st = write(lname, topic, chars, K)
                for attempt in range(3):
                    cov, unk = coverage(st["text"], K)
                    if cov >= 0.95:
                        break
                    st = write(lname, topic, chars, K, unk, st["text"])
                cov, unk = coverage(st["text"], K)
                if cov < 0.95:
                    audit.append({"key": key, "cov": cov, "unk": unk, "dropped": True})
                    print("  覆盖率不够，放弃", key, round(cov, 3))
                    continue
                st["q"] = questions(st["text"])
                cache[key] = st
                json.dump(cache, open(cache_f, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
            st = cache[key]
            cov, unk = coverage(st["text"], K)
            ss = sentences(st["text"])
            zh = translate(ss, f"分级读物「{st['title']}」")
            out.append({"id": key, "lv": lid, "lvn": lname, "topic": topic, "t": st["title"], "tf": furi(st["title"]), "s": [{"x": furi(s), "p": s, "zh": z} for s, z in zip(ss, zh)], "q": st.get("q", []), "cov": round(cov, 3), "unk": sorted(set(unk))})
            for s in ss:
                tts.append([s, "N"])
            audit.append({"key": key, "cov": cov, "unk": unk})
            print(key, st["title"], f"覆盖率 {cov:.1%}", "生词", unk[:8], "题", len(st.get("q", [])))
    open(os.path.join(ROOT, "site", "data", "reading.js"), "w", encoding="utf-8").write("/* 自动生成：tools/build_reading.py（AI 起草 + 覆盖率校验） */\nJ.READING = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
    json.dump(tts, open(os.path.join(ROOT, "work", "tts", "reading.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(audit, open(os.path.join(ROOT, "work", "audit", "reading.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
