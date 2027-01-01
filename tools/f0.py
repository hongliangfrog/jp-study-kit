"""给提前合成的 mp3 算音高曲线（基频 F0），网页里和学生的录音放在一起比。算法与 site/js/pitch.js 相同：
16 kHz 单声道 → 每 20 ms 一帧（窗长 40 ms）→ 归一化自相关找周期（70–400 Hz）→ 中值平滑 → 换算成相对本句中位数的半音。
用法：tools/.venv/bin/python tools/f0.py 组名     读 work/tts/{组名}.json，写 site/data/f0-{组名}.js（J.F0[哈希] = [半音×2 的整数，无声为 null]）
"""
import json
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402
from tts import akey, path_of  # noqa: E402

SR, HOP, WIN = 16000, 320, 640


def pcm(p):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, timeout=30).stdout
    return np.frombuffer(raw, dtype=np.float32)


def contour(x):
    out = []
    lo, hi = SR // 400, SR // 70
    rms_all = np.sqrt(np.mean(x ** 2)) + 1e-9
    for i in range(0, len(x) - WIN, HOP):
        f = x[i:i + WIN] - np.mean(x[i:i + WIN])
        if np.sqrt(np.mean(f ** 2)) < rms_all * 0.25:
            out.append(None)
            continue
        ac = np.correlate(f, f, "full")[WIN - 1:]
        ac = ac / (ac[0] + 1e-9)
        seg = ac[lo:hi]
        k = int(np.argmax(seg))
        if seg[k] < 0.45:
            out.append(None)
            continue
        k += lo
        if 1 <= k < len(ac) - 1:
            a, b, c = ac[k - 1], ac[k], ac[k + 1]
            k2 = k + 0.5 * (a - c) / (a - 2 * b + c + 1e-9)
            k = k2 if np.isfinite(k2) and abs(k2 - k) < 1 else k  # 抛物线插值偶尔发散，退回整数周期
        out.append(SR / k if k > 0 else None)
    v = [o for o in out if o]
    if not v:
        return []
    med = float(np.median(v))
    st = [None if o is None else 12 * np.log2(o / med) for o in out]
    sm = []
    for i in range(len(st)):  # 中值平滑（3 点），去掉倍频跳点
        w = [s for s in st[max(0, i - 1):i + 2] if s is not None]
        sm.append(None if st[i] is None or not w else float(np.median(w)))
    sm = [None if s is not None and abs(s) > 9 else s for s in sm]
    while sm and sm[0] is None:
        sm.pop(0)
    while sm and sm[-1] is None:
        sm.pop()
    return [None if s is None or not np.isfinite(s) else int(round(s * 2)) for s in sm]


def main(group):
    jobs = json.load(open(os.path.join(ROOT, "work", "tts", f"{group}.json"), encoding="utf-8"))
    out = {}
    for t, v in jobs:
        if v != "N":
            continue
        k = akey(t.strip(), v)
        p = path_of(k)
        if os.path.exists(p) and k not in out:
            out[k] = contour(pcm(p))
    open(os.path.join(ROOT, "site", "data", f"f0-{group}.js"), "w").write("Object.assign(J.F0 = J.F0 || {}, " + json.dumps(out, separators=(",", ":")) + ");\n")
    print("f0", group, len(out))


if __name__ == "__main__":
    for g in sys.argv[1:]:
        main(g)
