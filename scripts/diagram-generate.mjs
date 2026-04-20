#!/usr/bin/env node
// ============================================
// screenshot-kit: HTML Templates → PNG
// ============================================
// Usage:
//   node diagram-generate.mjs \
//     --templates-dir <dir> \
//     --out-dir <dir> \
//     [--viewport-width 1280] [--scale 1]
//
// Templates dir 内の全 *.html を PNG 化する。
// 出力ファイル名は `{input}.png`（拡張子だけ変換）
// ============================================
import { chromium } from 'playwright'
import { readFileSync, readdirSync, statSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'

const args = process.argv.slice(2)
function getArg(name, def) {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : def
}

const TEMPLATES_DIR = resolve(getArg('templates-dir', './templates'))
const OUT_DIR = resolve(getArg('out-dir', './output'))
const VP_W = parseInt(getArg('viewport-width', '1280'), 10)
const VP_H = parseInt(getArg('viewport-height', '900'), 10)
const DSF = parseInt(getArg('scale', '1'), 10)

async function main() {
  const files = readdirSync(TEMPLATES_DIR).filter((f) =>
    f.toLowerCase().endsWith('.html')
  )

  if (files.length === 0) {
    console.error(`❌ ${TEMPLATES_DIR} に .html ファイルがありません`)
    process.exit(1)
  }

  console.log(`🎨 diagram-generate 開始`)
  console.log(`   Templates: ${TEMPLATES_DIR} (${files.length}件)`)
  console.log(`   Viewport:  ${VP_W}x${VP_H} @${DSF}x`)
  console.log(`   Out:       ${OUT_DIR}\n`)

  mkdirSync(OUT_DIR, { recursive: true })

  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: VP_W, height: VP_H },
    deviceScaleFactor: DSF,
  })

  for (const f of files) {
    const htmlPath = join(TEMPLATES_DIR, f)
    const outPath = join(OUT_DIR, f.replace(/\.html$/i, '.png'))

    const page = await context.newPage()
    const html = readFileSync(htmlPath, 'utf-8')
    await page.setContent(html, { waitUntil: 'networkidle' })

    // コンテンツ高さを自動計測してクロップ
    const bodyHeight = await page.evaluate(() =>
      Math.ceil(document.body.scrollHeight)
    )
    await page.setViewportSize({ width: VP_W, height: bodyHeight })
    await page.waitForTimeout(100)

    await page.screenshot({ path: outPath, fullPage: false, type: 'png' })
    const size = statSync(outPath).size
    console.log(`✅ ${f} → ${outPath.split(/[\\/]/).pop()} (${(size / 1024).toFixed(1)}KB)`)
    await page.close()
  }

  await browser.close()
  console.log(`\n🎉 ${files.length}枚 完成`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
