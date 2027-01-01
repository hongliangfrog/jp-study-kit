"""GLB → .js（base64 内嵌）。网页是双击 file:// 打开的，不能 fetch 文件，所以模型做成脚本加载。
用法：tools/.venv/bin/python tools/glb2js.py   （把 site/media/3d/*.glb 全部转换）
"""
import base64
import glob
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402

for f in glob.glob(os.path.join(ROOT, "site", "media", "3d", "*.glb")):
    name = os.path.basename(f)[:-4]
    b64 = base64.b64encode(open(f, "rb").read()).decode()
    open(f[:-4] + ".js", "w").write(f"(J.GLB = J.GLB || {{}})[{name!r}] = '{b64}';\n".replace("'", "'"))
    print(name, os.path.getsize(f) // 1024, "KB →", len(b64) // 1024, "KB")
