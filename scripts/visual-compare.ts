/**
 * Visual A/B comparison — screenshots the content sections where changes
 * actually appear (inclusions, exclusions, highlights, description),
 * not just the hero image.
 *
 * For each product, finds the content sections on both staging and production,
 * scrolls to them, and takes targeted screenshots.
 *
 * Usage:
 *   pnpm exec tsx scripts/visual-compare.ts
 *   pnpm exec tsx scripts/visual-compare.ts --count 10
 */

import { mkdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { chromium, type Page } from "@playwright/test"

const args = process.argv.slice(2)
const countIdx = args.indexOf("--count")
const totalCount = countIdx >= 0 ? Number.parseInt(args[countIdx + 1]) : 60

const STAGING_BASE = "http://localhost:3000"
const PROD_BASE = "https://lanternroute.com"
const SOURCE_MAP_PATH = resolve(process.cwd(), "scripts/output/source-url-map.json")
const OUT_DIR = resolve(process.cwd(), "scripts/output/visual-compare")

mkdirSync(OUT_DIR, { recursive: true })

function pickRandom<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, n)
}

// Section selectors to look for content changes
const CONTENT_SECTIONS = [
  { name: "header", selector: "h1" },
  { name: "description", selector: "h2" },
  // Inclusions/exclusions — find heading then capture parent
  { name: "content", selector: ".prose, .space-y-12, [class*='grid gap']" },
]

/**
 * Scroll to the content area (past hero/gallery) and take a viewport-height
 * screenshot of the main content section where changes appear.
 */
async function screenshotContentArea(
  page: Page,
  outputPath: string,
): Promise<void> {
  // Find the first h2 (usually "About This Cruise" or description heading)
  // which marks where real content begins after the hero
  const contentStart = await page.evaluate(() => {
    // Try to find the content area after the gallery
    const markers = [
      // Detail page headings that mark content start
      ...document.querySelectorAll("h2"),
      // Description sections
      ...document.querySelectorAll(".prose"),
      // Separator after gallery
      ...document.querySelectorAll("hr, [class*='separator']"),
    ]

    for (const el of markers) {
      const rect = el.getBoundingClientRect()
      // Find first content element below the fold (past gallery)
      if (rect.top > 200) {
        return { top: Math.max(0, rect.top + window.scrollY - 40) }
      }
    }
    // Fallback: scroll to 30% of page
    return { top: document.body.scrollHeight * 0.2 }
  })

  // Scroll to content start
  await page.evaluate((scrollTop) => window.scrollTo(0, scrollTop), contentStart.top)
  await page.waitForTimeout(300)

  // Take viewport screenshot (what the user would see at this scroll position)
  await page.screenshot({ path: outputPath })

  // Also take a second screenshot scrolled further (inclusions area)
  const inclusionsPath = outputPath.replace(".png", "--inclusions.png")
  const inclusionsPos = await page.evaluate(() => {
    // Look for "Included" / "What's Included" headings
    const headings = document.querySelectorAll("h2, h3")
    for (const h of headings) {
      const text = h.textContent?.toLowerCase() ?? ""
      if (text.includes("included") || text.includes("inclusion") || text.includes("highlight")) {
        const rect = h.getBoundingClientRect()
        return { top: rect.top + window.scrollY - 40, found: true }
      }
    }
    // Fallback: scroll to 50% of page
    return { top: document.body.scrollHeight * 0.45, found: false }
  })

  await page.evaluate((scrollTop) => window.scrollTo(0, scrollTop), inclusionsPos.top)
  await page.waitForTimeout(300)
  await page.screenshot({ path: inclusionsPath })

  // Third screenshot: further down for excludes / cabin types / itinerary
  const deepPath = outputPath.replace(".png", "--deep.png")
  const deepPos = await page.evaluate(() => {
    const headings = document.querySelectorAll("h2, h3")
    for (const h of headings) {
      const text = h.textContent?.toLowerCase() ?? ""
      if (
        text.includes("not included") ||
        text.includes("exclusion") ||
        text.includes("cabin") ||
        text.includes("itinerary")
      ) {
        const rect = h.getBoundingClientRect()
        return { top: rect.top + window.scrollY - 40 }
      }
    }
    return { top: document.body.scrollHeight * 0.65 }
  })

  await page.evaluate((scrollTop) => window.scrollTo(0, scrollTop), deepPos.top)
  await page.waitForTimeout(300)
  await page.screenshot({ path: deepPath })
}

async function main() {
  const sourceMap = JSON.parse(readFileSync(SOURCE_MAP_PATH, "utf-8")) as Record<string, string>

  const cruiseSlugs = Object.keys(sourceMap)
    .filter((k) => k.startsWith("cruise:"))
    .map((k) => k.replace("cruise:", ""))
  const tourSlugs = Object.keys(sourceMap)
    .filter((k) => k.startsWith("tour:"))
    .map((k) => k.replace("tour:", ""))

  const cruiseCount = Math.ceil(totalCount / 2)
  const tourCount = totalCount - cruiseCount

  const samples = [
    ...pickRandom(cruiseSlugs, cruiseCount).map((s) => ({
      slug: s,
      type: "cruise" as const,
      path: `/cruises/${s}`,
    })),
    ...pickRandom(tourSlugs, tourCount).map((s) => ({
      slug: s,
      type: "tour" as const,
      path: `/tours/${s}`,
    })),
  ]

  console.log("=== Visual A/B Compare (Smart Scroll) ===")
  console.log(`Samples: ${cruiseCount} cruises + ${tourCount} tours = ${samples.length}`)
  console.log(`Staging: ${STAGING_BASE}`)
  console.log(`Production: ${PROD_BASE}`)
  console.log(`Output: ${OUT_DIR}`)
  console.log(`\nCaptures per product: 3 viewports (description, inclusions, deep)\n`)

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })

  let done = 0
  let errors = 0

  for (const sample of samples) {
    const label = `${sample.type}-${sample.slug}`

    try {
      // Staging
      const stagingPage = await context.newPage()
      await stagingPage.goto(`${STAGING_BASE}${sample.path}`, {
        waitUntil: "networkidle",
        timeout: 20000,
      })
      await stagingPage.waitForTimeout(500)
      await screenshotContentArea(stagingPage, resolve(OUT_DIR, `${label}--staging.png`))
      await stagingPage.close()

      // Production
      const prodPage = await context.newPage()
      await prodPage.goto(`${PROD_BASE}${sample.path}`, {
        waitUntil: "networkidle",
        timeout: 20000,
      })
      await prodPage.waitForTimeout(500)
      await screenshotContentArea(prodPage, resolve(OUT_DIR, `${label}--production.png`))
      await prodPage.close()

      done++
      process.stdout.write(".")
      if (done % 20 === 0) process.stdout.write(` ${done}/${samples.length}\n`)
    } catch (e) {
      errors++
      process.stdout.write("✗")
      console.error(`\n  Error on ${label}: ${e instanceof Error ? e.message : e}`)
    }
  }

  console.log(`\n\nDone: ${done} products, ${errors} errors`)
  console.log(`Screenshots: ${OUT_DIR} (${done * 6} files — 3 viewports × 2 envs)`)

  await browser.close()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
