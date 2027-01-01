<div align="center">

# jp-study-kit (Kotonoha Town)

**Open-source Japanese learning site framework, course production specs & local AI tutor toolchain**  
Bring your own textbooks (BYO) · Static learning site · Grammar/vocab/exam builders · Production SOP & prompts

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="License MIT" /></a>
  <img src="https://img.shields.io/badge/Web-HTML%20%2F%20CSS%20%2F%20JS-F59E0B?style=flat-square&logo=javascript&logoColor=white" alt="Web" />
  <img src="https://img.shields.io/badge/Tools-Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Mode-BYO%20Textbooks-0f172a?style=flat-square" alt="BYO Textbooks" />
</p>

<p>
  <a href="README.ja.md">日本語</a> ·
  <a href="README.md">中文说明</a> ·
  <a href="#structure">Structure</a> ·
  <a href="#quick-start">Quick Start</a>
</p>

<table align="center">
  <tr>
    <td align="center"><img src="docs/assets/jp-words.png" width="260" alt="Vocabulary Flashcards" /></td>
    <td align="center"><img src="docs/assets/jp-grammar.png" width="260" alt="Grammar Conjugation Table" /></td>
    <td align="center"><img src="docs/assets/jp-writing.png" width="260" alt="Writing Templates" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>Vocabulary Flashcards</b><br/>Clean, focused spaced review</sub></td>
    <td align="center"><sub><b>Grammar Table</b><br/>Furigana &amp; tap-to-listen examples</sub></td>
    <td align="center"><sub><b>Writing Templates</b><br/>Save key sentences for practice</sub></td>
  </tr>
</table>

<sub>*Note: Screenshots show the Chinese-speaker learner UI (learning content is Japanese).*</sub>

</div>

---

> ⚠️ **Copyright Notice**: No copyrighted textbook PDFs, scanned pages, audio/video media, or packaged archives are included. This repository provides only the **site framework, Python build toolchain, AI tutor launcher, and course production specifications/prompts**.

## Structure

```text
site/             Static Japanese learning web app source (js, css, vendor, data)
tools/            Lesson, vocabulary, grammar & exam builder scripts + local server
docs/specs/       Course production SOPs, upgrade plans, study guides & prompt library
课程导航.html      Course navigation template
启动AI助教.sh      Optional local AI tutor launcher
```

## Quick Start

```bash
python3 -m http.server 8000 --directory site
```

## License

[MIT License](LICENSE)
