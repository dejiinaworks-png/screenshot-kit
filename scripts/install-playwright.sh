#!/bin/bash
# screenshot-kit: Playwright セットアップ
# 実行: bash ~/.claude/skills/screenshot-kit/scripts/install-playwright.sh

set -e

echo "🧰 screenshot-kit セットアップ開始"

# Playwright がまだ入ってなければインストール
if ! npm list -g playwright 2>/dev/null | grep -q playwright; then
  echo "📦 Playwright インストール中..."
  npm install -g playwright
fi

# Chromium（headless shell）をダウンロード
echo "🌐 Chromium ダウンロード中..."
npx playwright install chromium --only-shell

echo "✅ セットアップ完了"
echo ""
echo "使い方:"
echo "  # ブラウザスクショ:"
echo "  node ~/.claude/skills/screenshot-kit/scripts/browser-capture.mjs --config ./jobs.json --out-dir ./out"
echo ""
echo "  # HTML図解:"
echo "  node ~/.claude/skills/screenshot-kit/scripts/diagram-generate.mjs --templates-dir ./templates --out-dir ./out"
