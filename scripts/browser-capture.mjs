#!/usr/bin/env node
// ============================================
// screenshot-kit: Browser URL → PNG
// ============================================
// Usage:
//   node browser-capture.mjs --config <jobs.json> --out-dir <dir>
//
// jobs.json format:
//   [{ "url": "...", "out": "01/file.png", "waitFor": "networkidle",
//      "delay": 2000, "desc": "description" }]
//
// Defaults:
//   viewport: 1280x800 @1x (拡大しすぎない)
// ============================================
import { chromium } from 'playwright'
import { readFileSync, statSync, mkdirSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'

const args = process.argv.slice(2)
function getArg(name, def) {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : def
}

const CONFIG = getArg('config', './capture-jobs.json')
const OUT_DIR = resolve(getArg('out-dir', './output'))
const VP_W = parseInt(getArg('viewport-width', '1280'), 10)
const VP_H = parseInt(getArg('viewport-height', '800'), 10)
const DSF = parseInt(getArg('scale', '1'), 10)

async function main() {
  let jobs
  try {
    jobs = JSON.parse(readFileSync(resolve(CONFIG), 'utf-8'))
  } catch (e) {
    console.error(`❌ Config 読み込み失敗: ${CONFIG}`)
    console.error(`   Usage: node browser-capture.mjs --config ./jobs.json --out-dir ./out`)
    process.exit(1)
  }

  console.log(`🌐 browser-capture 開始`)
  console.log(`   Viewport: ${VP_W}x${VP_H} @${DSF}x`)
  console.log(`   Jobs: ${jobs.length}件`)
  console.log(`   Out:  ${OUT_DIR}\n`)

  const browser = await chromium.launch()
  const context = await browser.newContext({
    viewport: { width: VP_W, height: VP_H },
    deviceScaleFactor: DSF,
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    locale: 'ja-JP',
  })

  const results = []

  for (const job of jobs) {
    const outPath = join(OUT_DIR, job.out)
    mkdirSync(dirname(outPath), { recursive: true })

    const page = await context.newPage()
    console.log(`📸 ${job.desc || job.url}`)
    console.log(`   → ${job.out}`)

    // networkidle → failure → domcontentloaded で再試行
    const waitFor = job.waitFor || 'networkidle'
    const delay = job.delay ?? 2000
    try {
      try {
        await page.goto(job.url, { waitUntil: waitFor, timeout: 30000 })
      } catch (e1) {
        if (waitFor === 'networkidle') {
          console.log(`   ⚠️ networkidle タイムアウト → domcontentloaded で再試行`)
          await page.goto(job.url, {
            waitUntil: 'domcontentloaded',
            timeout: 30000,
          })
        } else {
          throw e1
        }
      }
      await page.waitForTimeout(delay)

      // Cookie バナー自動閉じ
      const cookieSelectors = [
        'button:has-text("Accept")',
        'button:has-text("同意")',
        'button:has-text("OK")',
        '[aria-label="Close"]',
      ]
      for (const sel of cookieSelectors) {
        try {
          const el = page.locator(sel).first()
          if (await el.isVisible({ timeout: 500 })) {
            await el.click({ timeout: 500 })
            await page.waitForTimeout(300)
          }
        } catch {}
      }

      await page.screenshot({ path: outPath, fullPage: false, type: 'png' })
      const size = statSync(outPath).size
      console.log(`   ✅ ${(size / 1024).toFixed(1)}KB\n`)
      results.push({ job, ok: true, size })
    } catch (err) {
      console.log(`   ❌ ${err.message}\n`)
      results.push({ job, ok: false, error: err.message })
    } finally {
      await page.close()
    }
  }

  await browser.close()

  const ok = results.filter((r) => r.ok).length
  console.log(`===========================================`)
  console.log(`✅ 成功: ${ok} / ❌ 失敗: ${results.length - ok}`)
  for (const r of results.filter((r) => !r.ok)) {
    console.log(`   - ${r.job.out}: ${r.error}`)
  }
  process.exit(ok === results.length ? 0 : 1)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
