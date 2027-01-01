"""语音合成：按任务表批量合成 mp3（edge-tts），已有的跳过。文件名 = 网页端 J.hash(声音|文字)，见 site/js/core.js。
用法：flock /tmp/ai_learn_tts.lock tools/.venv/bin/python tools/tts.py 组名 [组名...]
任务表：work/tts/{组名}.json = [[文字, 声音代号], ...]，由各内容脚本生成
输出：site/media/audio/{前两位}/{哈希}.mp3、site/data/audio-{组名}.js（Object.assign(J.AUD, {哈希: 时长ms})）
声音：N 七海、K 圭太、N2 少女（七海升调）、K2 少年（圭太升调）。并发 ≤ 6。
"""
import asyncio
import json
import os
import subprocess
import sys

import edge_tts

sys.path.insert(0, os.path.dirname(__file__))
from books import ROOT  # noqa: E402

VOICE = {"N": ("ja-JP-NanamiNeural", "-8%", "+0Hz"), "K": ("ja-JP-KeitaNeural", "-8%", "+0Hz"),
         "N2": ("ja-JP-NanamiNeural", "-2%", "+28Hz"), "K2": ("ja-JP-KeitaNeural", "-2%", "+34Hz")}
OUT = os.path.join(ROOT, "site", "media", "audio")
PROXY = os.environ.get("TTS_PROXY") or None


def akey(text, v):
    """与 J.hash 相同：FNV-1a 32 位（按 UTF-16 码元）+ 长度的 36 进制"""
    s = f"{v}|{text}"
    units = s.encode("utf-16-le")
    h = 0x811C9DC5
    for i in range(0, len(units), 2):
        h ^= units[i] | (units[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    n = len(units) // 2
    b36 = ""
    while True:
        n, r = divmod(n, 36)
        b36 = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + b36
        if n == 0:
            break
    return f"{h:08x}{b36}"


def path_of(k):
    return os.path.join(OUT, k[:2], k + ".mp3")


def duration_ms(p):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True, timeout=20).stdout
        return int(float(out.strip()) * 1000)
    except Exception:  # noqa: BLE001
        return 0


async def synth(sem, text, v, stats):
    k = akey(text, v)
    p = path_of(k)
    if os.path.exists(p) and os.path.getsize(p) > 0:
        return
    name, rate, pitch = VOICE[v]
    async with sem:
        for attempt in range(4):
            try:
                data = bytearray()
                async for ch in edge_tts.Communicate(text, name, rate=rate, pitch=pitch, proxy=PROXY).stream():
                    if ch["type"] == "audio":
                        data += ch["data"]
                if data:
                    os.makedirs(os.path.dirname(p), exist_ok=True)
                    open(p + ".part", "wb").write(data)
                    os.replace(p + ".part", p)
                    stats["new"] += 1
                    return
            except Exception as e:  # noqa: BLE001
                stats["err"] = str(e)[:120]
            await asyncio.sleep(1.5 * (attempt + 1))
        stats["fail"] += 1


async def run(group):
    jobs = json.load(open(os.path.join(ROOT, "work", "tts", f"{group}.json"), encoding="utf-8"))
    jobs = list(dict.fromkeys((t.strip(), v) for t, v in jobs if t and t.strip()))
    stats = {"new": 0, "fail": 0}
    sem = asyncio.Semaphore(6)
    for i in range(0, len(jobs), 300):
        await asyncio.gather(*(synth(sem, t, v, stats) for t, v in jobs[i:i + 300]))
        print(f"[tts] {group} {min(i + 300, len(jobs))}/{len(jobs)} 新合成 {stats['new']} 失败 {stats['fail']}", flush=True)
    idx_path = os.path.join(ROOT, "work", "tts", f"{group}.dur.json")
    durs = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
    idx = {}
    for t, v in jobs:
        k = akey(t, v)
        p = path_of(k)
        if os.path.exists(p):
            if k not in durs:
                durs[k] = duration_ms(p)
            idx[k] = durs[k]
    json.dump(durs, open(idx_path, "w"))
    js = f"/* 自动生成：tools/tts.py {group}（{len(idx)} 段） */\nObject.assign(J.AUD, {json.dumps(idx, separators=(',', ':'))});\n"
    open(os.path.join(ROOT, "site", "data", f"audio-{group}.js"), "w", encoding="utf-8").write(js)
    print(f"[tts] {group} 完成：{len(idx)}/{len(jobs)} 段有声音 {stats}", flush=True)


if __name__ == "__main__":
    for g in sys.argv[1:]:
        asyncio.run(run(g))
