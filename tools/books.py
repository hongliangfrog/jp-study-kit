"""书目登记表：全站唯一的书号来源。其他脚本 `from books import BOOKS, pdf_path`。

书号规则：
  c8/c8n/c9/c9v  初中（八年级旧/新改版、九年级、九年级词汇语法表）
  g1/g2          高中人教版必修一、必修二
  bj1..bj6       新版中日交流标准日本语（初级上下、中级上下、高级上下）
  gk-*           高考专项（讲义、语法、作文）
  dc-*/jc-*      单词冲关、基础知识总结
kind: text = PDF 自带文字层；scan = 扫描件（需 OCR）
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF_DIR = os.path.join(os.path.dirname(ROOT), "pdf")

# (书号, 文件名前缀, 显示名, 分组, kind)
BOOKS = [
    ("dc1", "01", "单词日冲关打卡 · 初级上册", "单词与基础", "text"),
    ("gk-jy", "02", "高考日语考前冲刺讲义", "高考专项", "text"),
    ("dc2", "03", "单词冲关 · 高频动词", "单词与基础", "text"),
    ("jc1", "04", "日语基础知识总结 1", "单词与基础", "text"),
    ("jc2", "05", "日语基础知识总结 2", "单词与基础", "text"),
    ("gk-tk", "08", "语法填空做题技巧", "高考专项", "text"),
    ("gk-zw3", "09", "三扣作文", "高考专项", "scan"),
    ("gk-dzw", "11", "高考大作文", "高考专项", "text"),
    ("gk-xzw", "12", "三句话小作文模板", "高考专项", "text"),
    ("g2", "13", "人教版 普通高中日语 必修第二册", "高中教材", "text"),
    ("g1", "14", "人教版 普通高中日语 必修第一册", "高中教材", "text"),
    ("c8", "15", "初中日语 八年级（新教材）", "初中教材", "scan"),
    ("c9", "16", "初中日语 九年级全一册（新版）", "初中教材", "scan"),
    ("c9v", "17", "九年级 词汇表与语法项目", "初中教材", "scan"),
    ("gk-yf1", "18", "新东方 高考日语语法思维导图", "高考专项", "scan"),
    ("c8n", "19", "初中日语 八年级（新改版）", "初中教材", "scan"),
    ("gk-yf2", "20", "30 天搞定高考日语语法", "高考专项", "scan"),
    ("bj1", "21", "新版标准日本语 初级 上册", "标准日本语", "scan"),
    ("bj2", "22", "新版标准日本语 初级 下册", "标准日本语", "scan"),
    ("bj3", "23", "新版标准日本语 中级 上册", "标准日本语", "scan"),
    ("bj5", "24", "新版标准日本语 高级 上册", "标准日本语", "scan"),
    ("bj6", "25", "新版标准日本语 高级 下册", "标准日本语", "scan"),
    ("bj4", "26", "新版标准日本语 中级 下册", "标准日本语", "scan"),
]
BY_ID = {b[0]: b for b in BOOKS}


def pdf_path(bid):
    pre = BY_ID[bid][1]
    for f in sorted(os.listdir(PDF_DIR)):
        if f.startswith(pre) and f.endswith(".pdf"):
            return os.path.join(PDF_DIR, f)
    raise FileNotFoundError(bid)
