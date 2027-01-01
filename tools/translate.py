"""课文句子的中文参考译文 + 说话人性别/年龄（选配音用）。大模型起草，结果缓存在 work/zh_cache.json，网页上标「AI 参考译文」。
校验：条数必须一致；译文里不能残留假名；空译文重试一次。
translate(lines, ctx) -> [中文, ...]；speakers(names, sample) -> {名字: "F"|"M"|"?" , 年龄 "t"|"a"}
"""
import hashlib
import json
import os
import re
import threading

from books import ROOT
from llm import ask, ask_json

CACHE = os.path.join(ROOT, "work", "zh_cache.json")
_lock = threading.Lock()
_c = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}
SYS = ("你是中学日语老师，给中国初高中学生翻译课文。要求：忠实原文、自然通顺的现代汉语；人名、地名按课本习惯（中国人名用汉字原样，日本人名保留汉字）；"
       "不要解释、不要加注；只输出 JSON 数组，元素是与输入一一对应的中文字符串。")


def _k(s):
    return hashlib.md5(s.encode()).hexdigest()[:16]


def save():
    with _lock:
        tmp = CACHE + ".part"
        json.dump(_c, open(tmp, "w", encoding="utf-8"), ensure_ascii=False)
        os.replace(tmp, CACHE)


def translate(lines, ctx=""):
    todo = [s for s in dict.fromkeys(lines) if s.strip() and _k(s) not in _c]
    for i in range(0, len(todo), 15):
        chunk = todo[i:i + 15]
        for attempt in range(3):
            try:
                out = ask_json("背景：" + ctx + "\n逐条翻译成中文（输入是 JSON 数组）：\n" + json.dumps(chunk, ensure_ascii=False), system=SYS, max_tokens=6000, temperature=0.2)
                if isinstance(out, list) and len(out) == len(chunk) and all(isinstance(x, str) and x.strip() and not re.search(r"[\u3040-\u309f]{2,}", x) for x in out):
                    with _lock:
                        for s, z in zip(chunk, out):
                            _c[_k(s)] = z.strip()
                    break
            except Exception as e:  # noqa: BLE001
                print("  翻译重试", attempt, str(e)[:100])
        for x in chunk:  # 整批失败的，逐句再试
            if _k(x) in _c:
                continue
            try:
                z = ask("背景：" + ctx + "\n把这句日语翻译成自然的中文，只输出译文：\n" + x, system="你是中学日语老师。只输出中文译文，不要解释。", max_tokens=400, temperature=0.2).strip()
                if z and not re.search(r"[\u3040-\u309f]{2,}", z):
                    with _lock:
                        _c[_k(x)] = z
            except Exception as e:  # noqa: BLE001
                print("  单句翻译失败", str(e)[:80])
        save()
    return [_c.get(_k(s), "") for s in lines]


def speakers(names, sample):
    key = "SPK:" + _k(json.dumps(sorted(names), ensure_ascii=False) + sample[:600])
    if key in _c:
        return _c[key]
    try:
        out = ask_json("下面是日语课本会话。根据称呼、自称（僕/わたし）、课文情境，判断每个说话人的性别和年龄段。输出 JSON 对象：{说话人: [\"F\"或\"M\"或\"?\", \"t\"(学生/少年)或\"a\"(成年人)]}。\n说话人：" + json.dumps(names, ensure_ascii=False) + "\n会话片段：\n" + sample[:2500],
                       system="只输出 JSON。", max_tokens=800, temperature=0)
        if isinstance(out, dict):
            _c[key] = out
            save()
            return out
    except Exception as e:  # noqa: BLE001
        print("  说话人判断失败", str(e)[:100])
    return {}
