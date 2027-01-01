#!/bin/bash
# 启动「言の葉町」AI 助教本机服务（对话、日语语音合成、日语语音识别）。开着这个窗口，网页右下角的 AI 老师和 AI 伙伴就能用。
# 关掉窗口或按 Ctrl+C 就停止；网页的离线功能照常能用。
cd "$(dirname "$0")" || exit 1
exec tools/.venv/bin/python tools/server.py
