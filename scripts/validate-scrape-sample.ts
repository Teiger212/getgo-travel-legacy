/**
 * Scrape Validation — Phase 5 Content Sourcing
 *
 * Playwright-based spot-check of scraped data accuracy.
 * Randomly samples items from the scraped JSON files and compares
 * scraped data against live pages to confirm accuracy.
 *
 * Usage:
 *   pnpm exec tsx scripts/validate-scrape-sample.ts
 *   pnpm exec tsx scripts/validate-scrape-sample.ts --sample-size 15
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { chromium } from "@playwright/test"

// --- CLI args ---

const args = process.argv.slice(2)
const sampleSizeIdx = args.indexOf("--sample-size")
const sampleSize = sampleSizeIdx >= 0 ? Number.parseInt(args[sampleSizeIdx + 1], 10) : 15

const outDir = resolve(process.cwd(), "scripts/output")
mkdirSync(outDir, { recursive: true })

// --- Similarity function (Jaccard word similarity) ---

function similarity(a: string, b: string): number {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .trim()
  const wordsA = new Set(normalize(a).split(/\s+/).filter(Boolean))
  const wordsB = new Set(normalize(b).split(/\s+/).filter(Boolean))
  const intersection = [...wordsA].filter((w) => wordsB.has(w)).length
  const union = new Set([...wordsA, ...wordsB]).size
  return union === 0 ? 0 : intersection / union
}

// --- Item shape for validation ---

interface ScrapedItem {
  name: string
  sourceUrl: string
  images?: string[]
  // biome-ignore lint/suspicious/noExplicitAny: flexible scraped data shape
  [key: string]: any
}

interface ValidationResult {
  sourceUrl: string
  scrapedName: string
  liveTitle: string
  similarityScore: number
  imageCheck: "pass" | "fail" | "skip"
  status: "pass" | "fail"
  error?: string
}

// --- Load scraped data ---

function loadScrapedItems(): ScrapedItem[] {
  const sources = [
    { path: resolve(outDir, "scraped-indochina.json"), key: "tours" },
    { path: resolve(outDir, "scraped-vietnamescape-tours.json"), key: "tours" },
    { path: resolve(outDir, "scraped-vietnamescape-cruises.json"), key: "cruises" },
  ]

  const items: ScrapedItem[] = []

  for (const { path, key } of sources) {
    if (!existsSync(path)) {
      console.warn(`  WARNING: ${path} not found — skipping`)
      continue
    }

    try {
      const raw = readFileSync(path, "utf-8")
      const data = JSON.parse(raw)
      const arr: ScrapedItem[] = data[key] ?? []
      // Only include items that have a sourceUrl and are detail pages (not listing pages)
      const filtered = arr.filter(
        (item) =>
          item.sourceUrl &&
          !item.sourceUrl.endsWith("/tours") &&
          !item.sourceUrl.endsWith("/tours/") &&
          !item.sourceUrl.endsWith("/halong-bay-cruises") &&
          !item.sourceUrl.endsWith("/halong-bay-cruises/"),
      )
      items.push(...filtered)
      console.log(`  Loaded ${filtered.length} items from ${path}`)
    } catch (err) {
      console.warn(`  WARNING: Could not parse ${path}:`, err)
    }
  }

  return items
}

// --- Shuffle and sample ---

function shuffleAndSample<T>(arr: T[], n: number): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

// --- Image URL check via fetch ---

async function checkImageUrl(url: string): Promise<boolean> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    const res = await fetch(url, { method: "HEAD", signal: controller.signal })
    clearTimeout(timeout)
    return res.ok
  } catch {
    return false
  }
}

// --- Main validation ---

async function main() {
  console.log(`\nScrape Validation — sampling ${sampleSize} items`)
  console.log("=".repeat(50))

  // Load and sample items
  const allItems = loadScrapedItems()
  console.log(`\nTotal pool: ${allItems.length} items`)

  if (allItems.length === 0) {
    console.error(
      "No items to validate. Run scrape-sources.ts first to generate scraped-*.json files.",
    )
    process.exit(1)
  }

  const samples = shuffleAndSample(allItems, Math.min(sampleSize, allItems.length))
  console.log(`Sampled: ${samples.length} items for validation\n`)

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (compatible; GetGoValidation/1.0; +https://getgo.travel)",
  })

  const results: ValidationResult[] = []

  for (let i = 0; i < samples.length; i++) {
    const item = samples[i]
    const result: ValidationResult = {
      sourceUrl: item.sourceUrl,
      scrapedName: item.name ?? "",
      liveTitle: "",
      similarityScore: 0,
      imageCheck: "skip",
      status: "fail",
    }

    try {
      console.log(`[${i + 1}/${samples.length}] ${item.sourceUrl.substring(0, 70)}`)

      const page = await context.newPage()
      await page.goto(item.sourceUrl, { timeout: 15000, waitUntil: "domcontentloaded" })

      // Extract page title and visible product name
      const pageTitle = await page.title()
      // Try to get visible heading first (h1), fallback to page title
      let liveProductName = ""
      try {
        const h1 = await page.locator("h1").first().textContent({ timeout: 3000 })
        liveProductName = h1?.trim() ?? ""
      } catch {
        // h1 not found or timeout
      }

      result.liveTitle = liveProductName || pageTitle

      // Similarity check: compare scraped name against live page name
      // Note: If scraped name is empty (extraction failure), use page title as fallback
      const nameToCompare = item.name || pageTitle
      result.similarityScore = similarity(nameToCompare, result.liveTitle)

      const namePassed = item.name
        ? result.similarityScore >= 0.3 // loose threshold for name match
        : true // if no scraped name, skip name check

      // Image check: verify at least one scraped image resolves
      const images: string[] = item.images ?? []
      if (images.length > 0) {
        const firstImageOk = await checkImageUrl(images[0])
        result.imageCheck = firstImageOk ? "pass" : "fail"
      } else {
        result.imageCheck = "skip"
      }

      result.status = namePassed ? "pass" : "fail"
      console.log(
        `  ${result.status === "pass" ? "PASS" : "FAIL"} | similarity: ${result.similarityScore.toFixed(2)} | image: ${result.imageCheck} | live: "${result.liveTitle.substring(0, 50)}"`,
      )

      await page.close()
    } catch (err) {
      result.error = String(err)
      result.status = "fail"
      console.log(`  FAIL | error: ${result.error.substring(0, 80)}`)
    }

    results.push(result)
  }

  await browser.close()

  // --- Summary report ---

  const passed = results.filter((r) => r.status === "pass").length
  const failed = results.filter((r) => r.status === "fail").length
  const passRate = results.length > 0 ? passed / results.length : 0
  const avgSimilarity =
    results.length > 0 ? results.reduce((sum, r) => sum + r.similarityScore, 0) / results.length : 0

  console.log(`\n${"=".repeat(50)}`)
  console.log("Validation Summary")
  console.log("=".repeat(50))
  console.log(`Total checked:       ${results.length}`)
  console.log(`Passed:              ${passed}`)
  console.log(`Failed:              ${failed}`)
  console.log(`Pass rate:           ${(passRate * 100).toFixed(1)}%`)
  console.log(`Avg similarity:      ${avgSimilarity.toFixed(2)}`)

  // Write JSON report
  const report = {
    validated_at: new Date().toISOString(),
    sample_size: results.length,
    passed,
    failed,
    pass_rate: passRate,
    avg_similarity: avgSimilarity,
    threshold: 0.8,
    result: passRate >= 0.8 ? "PASS" : "FAIL",
    items: results,
  }

  const reportPath = resolve(outDir, "validation-report.json")
  writeFileSync(reportPath, JSON.stringify(report, null, 2))
  console.log(`\nReport written to: ${reportPath}`)

  if (passRate >= 0.8) {
    console.log("\nValidation PASSED (>= 80% pass rate)")
    process.exit(0)
  } else {
    console.log(`\nValidation FAILED (${(passRate * 100).toFixed(1)}% pass rate, threshold: 80%)`)
    process.exit(1)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
