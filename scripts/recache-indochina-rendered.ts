/**
 * Playwright-render each indochinatoday cruise that has detectable cabin data,
 * save the post-render HTML to scripts/output/source-cache-rendered/<slug>.html.
 *
 * Run on the 29 cruises classified as accordion / both / narrative / headings-only.
 * Skips minimal cruises.
 *
 * Run: pnpm exec tsx scripts/recache-indochina-rendered.ts [--force]
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { type Browser, chromium } from "@playwright/test"

const CONCURRENCY = 4
const PAGE_TIMEOUT_MS = 45000
const force = process.argv.includes("--force")

async function renderOne(
  browser: Browser,
  slug: string,
  url: string,
  dest: string,
): Promise<boolean> {
  const ctx = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  })
  const page = await ctx.newPage()
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: PAGE_TIMEOUT_MS })
    await page.waitForTimeout(2500)
    for (let i = 0; i < 20; i++) {
      await page.evaluate((y) => window.scrollTo(0, y), i * 800)
      await page.waitForTimeout(120)
    }
    await page.waitForTimeout(500)
    const html = await page.content()
    writeFileSync(dest, html)
    return true
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`  FAIL ${slug}: ${msg.slice(0, 100)}`)
    return false
  } finally {
    await ctx.close()
  }
}

async function main() {
  const classPath = resolve(process.cwd(), "scripts/output/indochina-classification.json")
  type Cls = { results: Array<{ slug: string; category: string; sourceUrl: string }> }
  const cls: Cls = JSON.parse(readFileSync(classPath, "utf-8"))

  const targets = cls.results.filter(
    (r) =>
      r.category === "accordion" ||
      r.category === "narrative" ||
      r.category === "both" ||
      r.category === "headings-only",
  )
  console.log(`Rendering ${targets.length} indochinatoday cruises (non-minimal)\n`)

  const outDir = resolve(process.cwd(), "scripts/output/source-cache-rendered")
  mkdirSync(outDir, { recursive: true })

  const browser = await chromium.launch()
  let done = 0
  let skipped = 0
  let failed = 0
  const queue = targets.slice()
  async function worker() {
    while (queue.length > 0) {
      const item = queue.shift()
      if (!item) return
      const dest = resolve(outDir, `${item.slug}.html`)
      if (existsSync(dest) && statSync(dest).size > 5000 && !force) {
        skipped++
        continue
      }
      const ok = await renderOne(browser, item.slug, item.sourceUrl, dest)
      if (ok) done++
      else failed++
      const total = done + skipped + failed
      if (total % 5 === 0 || total === targets.length) {
        console.log(`  ${total}/${targets.length} processed`)
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()))
  await browser.close()

  console.log(`\n=== Render summary ===`)
  console.log(`Rendered: ${done}`)
  console.log(`Skipped (already cached): ${skipped}`)
  console.log(`Failed:   ${failed}`)
  console.log(`Wrote to: ${outDir}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
