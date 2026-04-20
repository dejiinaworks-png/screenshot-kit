---
name: screenshot-kit
description: |
  マニュアルや資料向けの画像を自動生成するスキルキット。
  2つの主要機能を提供：
  (1) ブラウザ画面の自動スクショ（Playwright / 複数URLを一括処理）
  (2) HTML/CSSで描いた図解を高解像度PNG化（パステルカラー・絵文字対応）

  標準設定: viewport 1280×800 / deviceScaleFactor 1（拡大しすぎない）
  出力形式: PNG / 色空間: sRGB / 命名規則: `{番号}/{ファイル名}.png` 推奨

  発火トリガー:
  「スクショ自動化」「スクリーンショット撮って」「図解生成」
  「screenshot-kit」「マニュアル画像」「manual-screenshot」
  「インフォグラフィック作って」
user-invocable: true
allowed-tools:
  - Bash
  - Read
  - Write
  - Edit
---

# screenshot-kit スキル

マニュアル・学習教材・LP・プレゼン資料向けの画像を、
コード1行で量産するためのスキルキット。

## 使い方（3パターン）

### パターンA：ブラウザスクショ（URL → PNG）

```bash
node ~/.claude/skills/screenshot-kit/scripts/browser-capture.mjs \
  --config ./capture-jobs.json \
  --out-dir ./public/images
```

`capture-jobs.json` の書式：

```json
[
  {
    "url": "https://claude.ai/",
    "out": "01/homepage.png",
    "waitFor": "networkidle",
    "delay": 2000,
    "desc": "Claude.ai トップ"
  }
]
```

### パターンB：HTML 図解 → PNG

```bash
node ~/.claude/skills/screenshot-kit/scripts/diagram-generate.mjs \
  --templates-dir ./my-templates \
  --out-dir ./public/images
```

テンプレHTML（例は `templates-sample/` 参照）を書けば、自動で PNG 化される。

### パターンC：マニュアルのプレースホルダ一括処理

マニュアル内の `> 📸 **[スクショ配置]**：...` 形式のブロックを
自動検出して置換できる。`examples/manual-pipeline.mjs` 参照。

## 標準設定

| 項目 | 値 | 理由 |
|------|----|------|
| viewport 幅 | **1280px** | 情報量と見やすさのバランス |
| viewport 高さ | **800px** | 通常のラップトップサイズ |
| deviceScaleFactor | **1** | 2にすると2倍巨大化するので通常はオフ |
| userAgent | Chrome 131（Win）| 実ブラウザと見た目を揃える |
| locale | ja-JP | 日本語UI優先 |
| 待機方式 | networkidle → domcontentloaded fallback | サイトにより失敗するため |

**`deviceScaleFactor: 2`（Retina）を使うと画像が2倍大きくなります。** 配信サイトで表示する用途なら 1 を推奨。

## やること

1. `scripts/browser-capture.mjs` で URL をスクショ
2. `scripts/diagram-generate.mjs` で HTML を PNG 化
3. 出力を指定フォルダに配置

## フォルダ構成

```
screenshot-kit/
├── SKILL.md                    ← この指示書
├── scripts/
│   ├── browser-capture.mjs     ← URL → PNG（CLI、汎用）
│   ├── diagram-generate.mjs    ← HTML → PNG（CLI、汎用）
│   └── install-playwright.sh   ← 初回セットアップ
├── templates-sample/
│   ├── 3-tier-relation.html    ← 3層関係図のひな型
│   ├── step-flow.html          ← ステップフローのひな型
│   ├── pyramid.html            ← ピラミッド図のひな型
│   └── concept-map.html        ← コンセプトマップのひな型
├── examples/
│   ├── example-jobs.json       ← capture-jobs.json サンプル
│   └── manual-pipeline.mjs     ← マニュアル用完全パイプライン
└── README.md                   ← 人間向けドキュメント
```

## 初回セットアップ

```bash
# Playwright とブラウザを入れる（初回だけ）
bash ~/.claude/skills/screenshot-kit/scripts/install-playwright.sh
```

## 推奨ワークフロー

1. 撮影したい URL 一覧を JSON で書く
2. 図解を HTML で書く（絵文字 + パステルカラー推奨）
3. スクリプト実行 → PNG が出力
4. 画像配信用フォルダ（例：`learning-site/public/`）にコピー
5. git push で本番反映

## NOT for

- 動画キャプチャ（静止画専用）
- OCR・文字認識（別スキル）
- 画像圧縮の超最適化（生成のみ担当）
- 認証付きページのスクショ（未ログインで撮影する想定）

## リスク等級

**R0**：生成物はやり直せる。失敗しても影響が閉じる。全自動OK。
