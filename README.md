<div align="center">

# 日语学习与课件生产工具套件（jp-study-kit · 言の葉町）

**开源的日语学习网站框架、课件自动化生产规范与本地 AI 助教工具链**  
自备教材（BYO）· 静态学习站 · 语法/词汇/真题构建脚本 · 课件生产总规范与提示词库

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="License MIT" /></a>
  <img src="https://img.shields.io/badge/Web-HTML%20%2F%20CSS%20%2F%20JS-F59E0B?style=flat-square&logo=javascript&logoColor=white" alt="Web" />
  <img src="https://img.shields.io/badge/Tools-Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Mode-BYO%20Textbooks-0f172a?style=flat-square" alt="BYO Textbooks" />
</p>

<p>
  <a href="README.ja.md">日本語</a> ·
  <a href="README.en.md">English</a> ·
  <a href="#目录结构">目录结构</a> ·
  <a href="#快速开始">快速开始</a>
</p>

<table align="center">
  <tr>
    <td align="center"><img src="docs/assets/jp-words.png" width="260" alt="单词屋闪卡" /></td>
    <td align="center"><img src="docs/assets/jp-grammar.png" width="260" alt="语法变形总表" /></td>
    <td align="center"><img src="docs/assets/jp-writing.png" width="260" alt="写作模板与收藏" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>单词屋 · 闪卡</b><br/>简洁专注的翻面复习体验</sub></td>
    <td align="center"><sub><b>语法工坊 · 总表</b><br/>假名注音与点读发声</sub></td>
    <td align="center"><sub><b>写作模板 · 收藏</b><br/>高频句型收藏与原稿纸练习</sub></td>
  </tr>
</table>

</div>

---

> ⚠️ **版权声明**：本仓库**不包含**任何受版权保护的教材 PDF、扫描页、衍生音视频或成品压缩包。仅开源**学习站前端框架、自动化生成工具链、AI 助教脚本与课程生产规范/提示词**。

## 目录结构

```text
site/             日语学习站前端源码（js、css、vendor、data）
tools/            课程/词汇/语法/真题构建脚本、本地服务与测试
docs/specs/       独家课件生产总规范、课程形态升级方案、学习方案与提示词
课程导航.html      课程总览导航入口模板
启动AI助教.sh      本地 AI 助教服务启动脚本（可选）
```

## 快速开始

```bash
python3 -m http.server 8000 --directory site
```

## 开源协议

[MIT License](LICENSE)
