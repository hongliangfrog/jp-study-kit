"""扫描页 → 结构化文字（视觉大模型逐字转写），按页存 JSON，可断点续跑，可并发 2。
用法：tools/.venv/bin/python tools/vision.py 书号 页码表达式 [--kind lesson|vocab|grammar|plain] [--model qwen3.8-max] [--tag v1]
  页码表达式：  8-205  或  2,3,5-9   （PDF 页码，从 1 开始）
输出：work/vision/{书号}/{tag}/p0008.json  {"page":8,"model":…,"kind":…,"data":{…模型输出…}}
规则：只转写，不翻译不纠错；注音假名记为 {漢字|かな}；看不清的字记为 〓。
"""
import argparse
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import pymupdf

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT, pdf_path  # noqa: E402
from llm import ask_json  # noqa: E402

COMMON = """你是严谨的日语教材转写员。逐字转写这一页扫描图片上的文字。
硬性规则：
1. 只转写看到的字，不翻译、不改写、不补全、不纠错；原文有错字也照抄。看不清的字写成 〓。
2. 日文汉字上方的注音小字（ルビ），写成 {漢字|かな}，例如 {図書館|としょかん}、{羊|ひつじ}{肉|にく}。没有注音的汉字照常写。
3. 日文用日本字形（例如 図 歩 写 直），不要换成中文简体字；中文部分照原样写简体。
4. 保留题号、圈号（①②…）、括号、下划线空格（写成 ＿＿）。
5. 页眉页脚里的页码写进 page_no（书上印的页码，整数；没有就 null），页眉页脚的其他字不要写进 blocks。
6. 只输出 JSON，不要任何解释。"""

KIND = {
    "lesson": COMMON + """
输出格式：{"page_no": 整数或null, "blocks": [块, ...]}，按阅读顺序。块的类型：
- {"t":"h","x":"标题文字","lv":1|2|3}  单元名=1、课名=2、栏目名（ステップ1、やりましょう、练习、读一读、生词表1、单元小结……）=3
- {"t":"d","sp":"说话人","x":"台词"}  对话的一行；说话人照原文（如 中山、張、A、甲）
- {"t":"ja","x":"日文段落"}  非对话的日文正文、书信、短文
- {"t":"zh","x":"中文段落"}  中文说明、任务要求、小建议、加油站等
- {"t":"q","n":"题号","x":"题目全文（含选项，空格写 ＿＿）"}  练习题
- {"t":"w","kana":"假名","acc":"声调数字或空","kanji":"汉字写法或空","pos":"词性原文","zh":"中文释义"}  生词表的一个词条
- {"t":"img","x":"插图内容的简短中文描述"}""",
    "vocab": COMMON + """
这是书末词汇表。输出格式：{"page_no": 整数或null, "head": "本页出现的假名行标题（如 あ、い）用逗号连接", "rows": [词条, ...]}。
每个词条：{"star": 带*号为true否则false, "kana":"假名(不含声调圈号)", "acc":"圈号里的声调数字，如 0、1、2；多个用逗号；没有写空", "kanji":"【】或［］里的汉字写法，没有写空", "pos":"词性原文，去掉外层括号", "zh":"中文释义原文", "ref":"课号，如 1-1、12-2"}
一个词条跨两行时合并成一条。声调圈号 ⓪ 是 0。""",
    "grammar": COMMON + """
这是语法项目表（表格）。输出格式：{"page_no": 整数或null, "section":"本页的大标题（如 七、主要表达形式）", "rows": [{"form":"表达形式", "meaning":"意义", "examples":["例句1","例句2"], "ref":"课次"}]}。
表格中同一单元格跨行的内容合并。没有的字段写空字符串。""",
    "plain": COMMON + """
输出格式：{"page_no": 整数或null, "blocks": [{"t":"h|p|ja|zh|q|img","x":"文字"}]}，按阅读顺序；
h=标题，ja=日文段落，zh=中文段落，p=中日混合段落，q=题目（含选项），img=插图的简短中文描述。表格按行写成 p 块，单元格之间用 ｜ 分隔。""",
}


def parse_pages(expr):
    out = []
    for part in expr.split(","):
        if "-" in part:
            a, b = part.split("-")
            out += list(range(int(a), int(b) + 1))
        elif part:
            out.append(int(part))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("book")
    ap.add_argument("pages")
    ap.add_argument("--kind", default="lesson")
    ap.add_argument("--model", default="qwen3.8-max")
    ap.add_argument("--tag", default="v1")
    ap.add_argument("--width", type=int, default=1400)
    ap.add_argument("--workers", type=int, default=2)
    a = ap.parse_args()
    doc = pymupdf.open(pdf_path(a.book))
    lock = threading.Lock()
    out_dir = os.path.join(ROOT, "work", "vision", a.book, a.tag)
    os.makedirs(out_dir, exist_ok=True)
    pages = [p for p in parse_pages(a.pages) if 1 <= p <= doc.page_count and not os.path.exists(os.path.join(out_dir, f"p{p:04d}.json"))]
    print(f"[vision] {a.book} {a.kind} 待做 {len(pages)} 页", flush=True)
    stats = {"ok": 0, "fail": 0}

    def one(p):
        with lock:  # PyMuPDF 不是线程安全的
            pg = doc[p - 1]
            z = a.width / pg.rect.width
            jpg = pg.get_pixmap(matrix=pymupdf.Matrix(z, z)).tobytes("jpg", jpg_quality=85)
        t0 = time.time()
        for attempt in range(3):
            try:
                data = ask_json("请转写这一页。", system=KIND[a.kind], images=[jpg], model=a.model, max_tokens=8000, temperature=0)
                break
            except Exception as e:  # noqa: BLE001
                err = str(e)[:160]
                time.sleep(5)
        else:
            with lock:
                stats["fail"] += 1
            print(f"[vision] p{p} 失败 {err}", flush=True)
            return
        rec = {"page": p, "model": a.model, "kind": a.kind, "sec": round(time.time() - t0, 1), "data": data}
        tmp = os.path.join(out_dir, f"p{p:04d}.json.part")
        json.dump(rec, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
        os.replace(tmp, tmp[:-5])
        with lock:
            stats["ok"] += 1
        print(f"[vision] p{p} ok {rec['sec']}s", flush=True)

    with ThreadPoolExecutor(max_workers=min(2, a.workers)) as ex:
        list(ex.map(one, pages))
    print(f"[vision] {a.book} 完成 {stats}", flush=True)


if __name__ == "__main__":
    main()
