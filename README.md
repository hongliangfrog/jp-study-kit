<div align="center">

# 日语学习与课件生产工具套件（jp-study-kit）

**开源的日语学习网站框架、课件自动化生产规范与本地 AI 助教工具链**  
自备教材（BYO）· 静态学习站 · 语法/词汇/真题构建脚本 · 课件生产总规范与提示词库

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="License MIT" /></a>
  <img src="https://img.shields.io/badge/Web-HTML%20%2F%20CSS%20%2F%20JS-F59E0B?style=flat-square&logo=javascript&logoColor=white" alt="Web" />
  <img src="https://img.shields.io/badge/Tools-Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Mode-BYO%20Textbooks-0f172a?style=flat-square" alt="BYO Textbooks" />
</p>

<p>
  <a href="README.en.md">English</a> ·
  <a href="#目录结构">目录结构</a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="docs/specs/课件生产总规范.md">课件生产总规范</a>
</p>

</div>

---

> ⚠️ **版权声明**：本仓库**不包含**任何受版权保护的教材 PDF、扫描页、衍生音视频或成品压缩包。仅开源**学习站前端框架、自动化生成工具链、AI 助教脚本与课程生产规范/提示词**。请从合法渠道自行准备教材后再运行构建脚本。

## 目录结构

```text
site/             日语学习站前端源码（js、css、vendor、data）
tools/            课程/词汇/语法/真题构建脚本、本地服务与测试
docs/specs/       独家课件生产总规范、课程形态升级方案、学习方案与提示词
课程导航.html      课程总览导航入口模板
启动AI助教.sh      本地 AI 助教服务启动脚本（可选）
```

## 快速开始

1. **预览学习站**：
   ```bash
   python3 -m http.server 8000 --directory site
   ```
2. **使用课程生产规范与提示词**：
   - 查看 [课件生产总规范.md](docs/specs/课件生产总规范.md)
   - 查看 [日语学习方案与提示词.md](docs/specs/日语学习方案与提示词.md)
3. **构建数据（自备教材后）**：
   运行 `tools/` 下的 `build_lessons.py`、`build_words.py`、`build_gkgrammar.py`、`build_exam.py` 生成学习站数据。

## 开源协议

[MIT License](LICENSE)
