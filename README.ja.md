<div align="center">

# jp-study-kit（言の葉町）

**オープンソースの日本語学習サイト基盤・教材制作SOP・ローカルAIチューターツール群**  
教材は各自準備（BYO）· 静的学習サイト · 単語/文法/試験ビルダー · 制作標準仕様書とプロンプト集

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-10b981?style=flat-square" alt="License MIT" /></a>
  <img src="https://img.shields.io/badge/Web-HTML%20%2F%20CSS%20%2F%20JS-F59E0B?style=flat-square&logo=javascript&logoColor=white" alt="Web" />
  <img src="https://img.shields.io/badge/Tools-Python-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Mode-BYO%20Textbooks-0f172a?style=flat-square" alt="BYO Textbooks" />
</p>

<p>
  <a href="README.md">中文说明</a> ·
  <a href="README.en.md">English</a> ·
  <a href="#構成">構成</a> ·
  <a href="#クイックスタート">クイックスタート</a>
</p>

<table align="center">
  <tr>
    <td align="center"><img src="docs/assets/jp-words.png" width="260" alt="単語フラッシュカード" /></td>
    <td align="center"><img src="docs/assets/jp-grammar.png" width="260" alt="文法活用一覧（ふりがな付き）" /></td>
    <td align="center"><img src="docs/assets/jp-writing.png" width="260" alt="作文テンプレート・お気に入り" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>単語フラッシュカード</b><br/>シンプルで集中できる復習体験</sub></td>
    <td align="center"><sub><b>文法・活用一覧</b><br/>ふりがな表示と音声再生に対応</sub></td>
    <td align="center"><sub><b>作文テンプレート</b><br/>重要表現の保存と実践練習</sub></td>
  </tr>
</table>

<sub>※ スクリーンショットは中国語母語話者向け UI の画面例です（学習コンテンツは日本語）。</sub>

</div>

---

> ⚠️ **著作権について**：本リポジトリには、著作権保護された教材 PDF・スキャン画像・音声/動画メディア・配布アーカイブは**一切含まれていません**。学習サイトのフロントエンド基盤、Python 生成ツール群、AI チューター起動スクリプト、教材制作仕様書・プロンプト集のみを公開しています。

## 構成

```text
site/             日本語学習サイト（HTML / CSS / JS / data）
tools/            課・単語・文法・試験データの生成スクリプトとローカルサーバー
docs/specs/       教材制作標準仕様書・改善案・学習計画・プロンプト集
课程导航.html      コースナビゲーションテンプレート
启动AI助教.sh      ローカル AI チューター起動スクリプト（任意）
```

## クイックスタート

1. **ローカルでサイトをプレビュー**
   ```bash
   python3 -m http.server 8000 --directory site
   ```
2. **教材データの生成（各自で教材を準備後）**
   `tools/` 内の `build_lessons.py` / `build_words.py` / `build_gkgrammar.py` / `build_exam.py` を実行してデータを生成します。

## ライセンス

[MIT License](LICENSE)
