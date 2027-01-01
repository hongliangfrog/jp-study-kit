"""大模型调用（Anthropic 兼容接口）。密钥只从 secret.json 读取，不打印、不落盘。
from llm import ask;  ask("提示词", system="…", model="qwen3.8-max", images=[png_bytes])
并发：调用方自己控制（全站约定同时 ≤ 2 个请求）；429/5xx 自动退避重试。
"""
import base64
import json
import os
import time

import requests

SECRET = os.environ.get("JP_SECRET", "/data/workspace/ai_learn/tools/agent/secret.json")
_CFG = None


def _cfg():
    global _CFG
    if _CFG is None:
        _CFG = json.load(open(SECRET, encoding="utf-8"))["llm"]
    return _CFG


def ask(prompt, system="", model=None, max_tokens=4000, temperature=0.2, images=None, timeout=240, retries=5):
    c = _cfg()
    content = []
    for im in images or []:
        content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg" if im[:3] == b"\xff\xd8\xff" else "image/png",
                                                     "data": base64.b64encode(im).decode()}})
    content.append({"type": "text", "text": prompt})
    body = {"model": model or c.get("model"), "max_tokens": max_tokens, "temperature": temperature,
            "messages": [{"role": "user", "content": content}], "thinking": {"type": "disabled"}}
    if system:
        body["system"] = system
    h = {"Content-Type": "application/json", "anthropic-version": "2023-06-01", "x-api-key": c["token"], "Authorization": "Bearer " + c["token"]}
    url = c["base_url"].rstrip("/") + "/v1/messages"
    err = None
    for k in range(retries):
        try:
            r = requests.post(url, json=body, headers=h, timeout=timeout)
            if r.status_code == 200:
                d = r.json()
                return "".join(b.get("text", "") for b in d.get("content", []) if b.get("type") == "text")
            err = f"HTTP {r.status_code}: {r.text[:200]}"
            if r.status_code not in (429, 500, 502, 503, 504, 529):
                break
        except requests.RequestException as e:
            err = str(e)[:200]
        time.sleep(min(60, 3 * 2 ** k))
    raise RuntimeError("大模型调用失败：" + (err or "未知"))


def ask_json(prompt, **kw):
    """要求模型只回 JSON；自动剥掉 ```json 围栏。"""
    t = ask(prompt, **kw).strip()
    if t.startswith("```"):
        t = t.split("\n", 1)[1].rsplit("```", 1)[0]
    s = min([i for i in (t.find("["), t.find("{")) if i >= 0] or [0])
    return json.loads(t[s:])
