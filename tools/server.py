#!/usr/bin/env python3
"""言の葉町 · AI 助教本机服务（参照 ai_learn 的小墨服务）
  /api/ping  状态      /api/chat  大模型对话（流式 SSE）
  /api/tts   语音合成（edge-tts，日语七海/圭太、中文晓晓，按句缓存）
  /api/asr   语音识别（SenseVoice，日语/中文/英语）
只监听 127.0.0.1；网页要带 site/js/token.js 里的口令。密钥只从 secret.json 读（默认用 ai_learn 的配置），不进网页、不写日志。
启动：tools/.venv/bin/python tools/server.py   （或运行根目录的 启动AI助教.sh）
"""
import asyncio
import glob
import hashlib
import json
import os
import re
import secrets
import subprocess
import time

import edge_tts
from aiohttp import ClientSession, ClientTimeout, web

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SECRET = os.environ.get("JP_SECRET", "/data/workspace/ai_learn/tools/agent/secret.json")
CFG = json.load(open(SECRET, encoding="utf-8"))
# 语音识别模型：优先用本站下载的多语种 SenseVoice（2024-07-17，日语效果好）；ai_learn 里那份是粤语微调版，日语识别差
MODELS = os.environ.get("JP_ASR_MODELS") or next((d for d in (os.path.join(ROOT, "work", "vendor", "asr"), "/data/workspace/ai_learn/tools/agent/models") if glob.glob(os.path.join(d, "sherpa-onnx-sense-voice-*"))), os.path.join(ROOT, "work", "vendor", "asr"))
PORT = int(os.environ.get("JP_PORT", "8766"))
PROXY = CFG.get("proxy") or None
CACHE = os.path.join(ROOT, "work", "cache", "tts")
os.makedirs(CACHE, exist_ok=True)
TOKEN_JS = os.path.join(ROOT, "site", "js", "token.js")


def load_token():
    if os.path.exists(TOKEN_JS):
        m = re.search(r"JP_TOKEN\s*=\s*'([0-9a-f]{32})'", open(TOKEN_JS, encoding="utf-8").read())
        if m:
            return m.group(1)
    t = secrets.token_hex(16)
    with open(TOKEN_JS, "w", encoding="utf-8") as f:
        f.write(f"window.JP_TOKEN = '{t}'; window.JP_API = 'http://127.0.0.1:{PORT}';\n")
    return t


TOKEN = load_token()
STATS = {"chat": 0, "fail": 0, "tts": 0, "asr": 0, "t0": time.time()}
ALLOW = {"null", f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}"}


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


@web.middleware
async def guard(req, handler):
    origin = req.headers.get("Origin", "null")
    hdr = {"Access-Control-Allow-Origin": origin if origin in ALLOW else "null", "Access-Control-Allow-Headers": "Content-Type, X-JP-Token",
           "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Private-Network": "true", "Access-Control-Max-Age": "600", "Vary": "Origin"}
    if req.method == "OPTIONS":
        return web.Response(status=204, headers=hdr)
    if origin not in ALLOW or not secrets.compare_digest(req.headers.get("X-JP-Token", ""), TOKEN):
        return web.json_response({"ok": False, "msg": "口令不对"}, status=403, headers=hdr)
    try:
        resp = await handler(req)
    except web.HTTPException as e:
        resp = web.json_response({"ok": False, "msg": e.reason}, status=e.status)
    except Exception as e:  # noqa: BLE001
        log("出错", type(e).__name__, str(e)[:120])
        resp = web.json_response({"ok": False, "msg": "服务出错了"}, status=500)
    if not resp.prepared:
        resp.headers.update(hdr)
    return resp


async def cloud_stream(sess, system, messages, max_tokens, temperature):
    L = CFG["llm"]
    body = {"model": L["model"], "max_tokens": max_tokens, "temperature": temperature, "stream": True, "thinking": {"type": "disabled"}, "system": system, "messages": messages}
    h = {"Content-Type": "application/json", "anthropic-version": "2023-06-01", "Authorization": "Bearer " + L["token"], "x-api-key": L["token"]}
    async with sess.post(L["base_url"].rstrip("/") + "/v1/messages", json=body, headers=h, proxy=PROXY) as r:
        if r.status != 200:
            raise RuntimeError(f"HTTP {r.status}")
        buf = b""
        async for chunk in r.content.iter_any():
            buf += chunk
            while b"\n" in buf:
                line, buf = buf.split(b"\n", 1)
                line = line.strip()
                if not line.startswith(b"data:"):
                    continue
                try:
                    ev = json.loads(line[5:].strip() or b"{}")
                except ValueError:
                    continue
                if ev.get("type") == "content_block_delta" and ev.get("delta", {}).get("type") == "text_delta":
                    yield ev["delta"]["text"]


RECENT = []


async def chat(req):
    now = time.time()
    RECENT[:] = [t for t in RECENT if now - t < 600]
    if len(RECENT) >= 60:
        return web.json_response({"ok": False, "msg": "聊得太多啦，休息一会儿"}, status=429)
    RECENT.append(now)
    d = await req.json()
    system = str(d.get("system", ""))[:12000]
    messages = [{"role": m["role"], "content": str(m["content"])[:6000]} for m in d.get("messages", [])[-24:] if m.get("role") in ("user", "assistant") and m.get("content")]
    if not messages or messages[0]["role"] != "user":
        messages.insert(0, {"role": "user", "content": "你好"})
    max_tokens = max(50, min(int(d.get("max_tokens", 600)), 1800))
    temperature = max(0.0, min(float(d.get("temperature", 0.6)), 1.0))
    resp = web.StreamResponse(headers={"Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache",
                                       "Access-Control-Allow-Origin": req.headers.get("Origin", "null") if req.headers.get("Origin", "null") in ALLOW else "null"})
    await resp.prepare(req)
    send = lambda o: resp.write(("data: " + json.dumps(o, ensure_ascii=False) + "\n\n").encode())  # noqa: E731
    STATS["chat"] += 1
    t0 = time.time()
    try:
        async with ClientSession(timeout=ClientTimeout(total=150, sock_read=40)) as sess:
            await send({"t": "start"})
            async for txt in cloud_stream(sess, system, messages, max_tokens, temperature):
                await send({"t": "text", "d": txt})
        await send({"t": "done", "ms": int((time.time() - t0) * 1000)})
        log(f"chat {time.time() - t0:.1f}s")
    except Exception as e:  # noqa: BLE001
        STATS["fail"] += 1
        log("chat 失败", type(e).__name__, str(e)[:100])
        await send({"t": "error", "msg": "AI 暂时连不上，先用离线功能吧"})
    await resp.write_eof()
    return resp


TTS_SEM = asyncio.Semaphore(4)
VOICE = {"N": ("ja-JP-NanamiNeural", "-8%", "+0Hz"), "K": ("ja-JP-KeitaNeural", "-8%", "+0Hz"), "N2": ("ja-JP-NanamiNeural", "-2%", "+28Hz"), "K2": ("ja-JP-KeitaNeural", "-2%", "+34Hz"), "Z": ("zh-CN-XiaoxiaoNeural", "+0%", "+0Hz")}


async def tts(req):
    d = await req.json()
    text = re.sub(r"\s+", " ", str(d.get("text", ""))).strip()[:500]
    v = d.get("v") or "N"
    if not text or v not in VOICE:
        raise web.HTTPBadRequest(reason="参数不对")
    name, rate, pitch = VOICE[v]
    k = hashlib.md5(f"{v}|{text}".encode()).hexdigest()[:16]
    path = os.path.join(CACHE, k + ".mp3")
    if not os.path.exists(path):
        async with TTS_SEM:
            data = bytearray()
            for attempt in range(3):
                try:
                    async for ch in edge_tts.Communicate(text, name, rate=rate, pitch=pitch, proxy=PROXY).stream():
                        if ch["type"] == "audio":
                            data += ch["data"]
                    if data:
                        break
                except Exception:  # noqa: BLE001
                    await asyncio.sleep(0.6)
            if not data:
                raise web.HTTPServiceUnavailable(reason="语音合成暂时不可用")
            open(path + ".part", "wb").write(data)
            os.replace(path + ".part", path)
    STATS["tts"] += 1
    return web.FileResponse(path, headers={"Content-Type": "audio/mpeg", "Cache-Control": "max-age=86400"})


REC = {}


def recognizer(lang):
    if lang not in REC:
        import sherpa_onnx
        m = sorted(glob.glob(os.path.join(MODELS, "sherpa-onnx-sense-voice-*")))
        if not m:
            return None
        REC[lang] = sherpa_onnx.OfflineRecognizer.from_sense_voice(model=os.path.join(m[0], "model.int8.onnx"), tokens=os.path.join(m[0], "tokens.txt"), use_itn=True, num_threads=2, language=lang)
    return REC[lang]


def asr_sync(audio, lang):
    import numpy as np
    pcm = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1"], input=audio, capture_output=True, timeout=30).stdout
    a = np.frombuffer(pcm, dtype=np.float32)
    if a.size < 1600:
        return ""
    a = np.concatenate([np.zeros(8000, np.float32), a, np.zeros(4000, np.float32)])
    r = recognizer(lang)
    if r is None:
        return ""
    s = r.create_stream()
    s.accept_waveform(16000, a)
    r.decode_stream(s)
    t = s.result.text.strip()
    if lang in ("ja", "zh"):
        t = re.sub(r"(?<=[^\x00-\x7f])\s+(?=[^\x00-\x7f])", "", t)  # 日文、中文去掉字之间的空格
    return t


async def asr(req):
    lang = req.query.get("lang", "ja")
    if lang not in ("ja", "zh", "en"):
        lang = "ja"
    audio = await req.read()
    if not audio or len(audio) > 4_000_000:
        raise web.HTTPBadRequest(reason="录音太长或是空的")
    t0 = time.time()
    text = await asyncio.get_running_loop().run_in_executor(None, asr_sync, audio, lang)
    STATS["asr"] += 1
    return web.json_response({"ok": True, "text": text, "lang": lang, "ms": int((time.time() - t0) * 1000)})


async def ping(req):
    return web.json_response({"ok": True, "llm": CFG["llm"]["model"], "asr": bool(glob.glob(os.path.join(MODELS, "sherpa-onnx-sense-voice-*"))), "stats": {k: v for k, v in STATS.items() if k != "t0"}})


def main():
    app = web.Application(middlewares=[guard], client_max_size=5 * 1024 * 1024)
    app.add_routes([web.get("/api/ping", ping), web.post("/api/chat", chat), web.post("/api/tts", tts), web.post("/api/asr", asr)])
    log(f"言の葉町 AI 助教服务：http://127.0.0.1:{PORT}  模型 {CFG['llm']['model']}")
    web.run_app(app, host="127.0.0.1", port=PORT, print=None, access_log=None)


if __name__ == "__main__":
    main()
