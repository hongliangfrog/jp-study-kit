"""数据清单：网页加载「可选」数据前先查清单，文件不存在就不请求（避免控制台报错）。每次生成数据后重跑。
输出：site/data/manifest.js（J.MANIFEST = {相对路径: 字节数}）
"""
import glob
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402

site = os.path.join(ROOT, "site")
m = {}
for pat in ("data/*.js", "data/kvg/*.js", "media/3d/*.js"):
    for f in glob.glob(os.path.join(site, pat)):
        rel = os.path.relpath(f, site)
        if rel != "data/manifest.js":
            m[rel] = os.path.getsize(f)
open(os.path.join(site, "data", "manifest.js"), "w").write("J.MANIFEST = " + json.dumps(m, separators=(",", ":")) + ";\n")
print("manifest", len(m))
