/**
 * Smart Playwright scraper — only fetches missing data per tour, per source site.
 *
 * Site layouts:
 *
 * indochinatodaytravel.com:
 *   - Includes: hidden accordion `.accordion-item-h` with title matching /includ/i
 *     → content in `.ao-scout-accordion__content` (hidden via CSS, readable from DOM)
 *   - Excludes: same pattern, title matching /exclud/i
 *   - Itinerary: visible HTML under h2 "Detailed Itinerary" / "Itinerary" → h3 subheadings
 *     (already captured by Jina in most cases)
 *   - NO tab clicks needed — all in DOM
 *
 * vietnamescapetours.com:
 *   - Includes: click "Trip Notes" tab → h2 "Inclusions" → ul list
 *   - Excludes: same tab → h2 "Exclusions" → ul list
 *   - Itinerary: click "Full Itinerary" tab → day accordion panels
 *   - REQUIRES tab clicks to render content
 *
 * Usage:
 *   pnpm exec playwright test scripts/playwright-scrape-missing.ts
 *   # Or directly:
 *   pnpm exec tsx scripts/playwright-scrape-missing.ts
 */
import { readFileSync, writeFileSync } from "fs"
import { resolve } from "path"
import { chromium } from "@playwright/test"

const outDir = resolve(__dirname, "output")
const resultsPath = resolve(outDir, "rescrape-results.json")

interface ItinEntry { day: string; title: string; description: string }
interface ParsedContent {
  description: string; highlights: string[]; includes: string[]; excludes: string[]
  itinerary: ItinEntry[]; price: string | null; duration: string | null; images: string[]
}
interface RescrapeResult {
  slug: string; source: string; sourceUrl: string; matchAction: string; sanityMatch: string
  parsed: ParsedContent; rawMarkdown: string; fetchedAt: string
}

const results: RescrapeResult[] = JSON.parse(readFileSync(resultsPath, "utf-8"))
const resultMap = new Map(results.map((r) => [r.slug, r]))

// Build work list: only tours missing data
interface WorkItem {
  slug: string
  source: string
  url: string
  needsIncludes: boolean
  needsExcludes: boolean
  needsItinerary: boolean
}

const work: WorkItem[] = results
  .filter((r) => r.sourceUrl && (r.parsed.includes.length === 0 || r.parsed.excludes.length === 0 || r.parsed.itinerary.length === 0))
  .map((r) => ({
    slug: r.slug,
    source: r.source,
    url: r.sourceUrl,
    needsIncludes: r.parsed.includes.length === 0,
    needsExcludes: r.parsed.excludes.length === 0,
    needsItinerary: r.parsed.itinerary.length === 0,
  }))

console.log(`Total tours: ${results.length}`)
console.log(`Need scraping: ${work.length}`)
console.log(`  indochina: ${work.filter((w) => w.source === "indochina").length}`)
console.log(`  vietnamescape: ${work.filter((w) => w.source === "vietnamescape").length}`)
console.log()

// ── Site-specific extractors ───────────────────────────────────────────

async function extractIndochina(page: any, needs: WorkItem): Promise<{ includes: string[]; excludes: string[]; itinerary: ItinEntry[] }> {
  return page.evaluate((n: { needsIncludes: boolean; needsExcludes: boolean; needsItinerary: boolean }) => {
    const result = { includes: [] as string[], excludes: [] as string[], itinerary: [] as { day: string; title: string; description: string }[] }

    // Includes & Excludes: read from hidden accordion DOM
    const accItems = document.querySelectorAll(".accordion-item-h")
    for (const acc of accItems) {
      const titleEl = acc.querySelector(".accordion-title-h")
      const contentEl = acc.querySelector(".ao-scout-accordion__content")
      if (!titleEl || !contentEl) continue

      const titleText = titleEl.textContent.trim().toLowerCase()
      const items = contentEl.textContent.trim()
        .split("\n")
        .map((l: string) => l.replace(/^[-\u2013*]\s*/, "").trim())
        .filter((l: string) => l.length > 2 && l.length < 300)

      if (n.needsIncludes && titleText.match(/includ|inclusion/)) {
        result.includes = items
      }
      if (n.needsExcludes && titleText.match(/exclud|exclusion/)) {
        result.excludes = items
      }
    }

    // Itinerary: visible HTML under "Detailed Itinerary" or "Itinerary" h2
    if (n.needsItinerary) {
      const h2s = Array.from(document.querySelectorAll("h2"))
      const itinH2 = h2s.find((h) => h.textContent.match(/Detailed Itinerary|^Itinerary$/))
      if (itinH2) {
        // Collect h3 siblings after itinH2's parent section
        const container = itinH2.closest(".aa-tour-itinerary__text") || itinH2.parentElement
        if (container) {
          const h3s = container.querySelectorAll("h3")
          for (const h3 of h3s) {
            const heading = h3.textContent.trim()
            if (heading.length < 3) continue
            // Get following paragraphs until next h3 or h2
            let desc = ""
            let el = h3.nextElementSibling
            while (el && el.tagName !== "H3" && el.tagName !== "H2") {
              if (el.tagName === "P") desc += el.textContent.trim() + " "
              el = el.nextElementSibling
            }
            result.itinerary.push({
              day: `Stop ${result.itinerary.length + 1}`,
              title: heading,
              description: desc.trim().slice(0, 500),
            })
          }
        }
      }
    }

    return result
  }, needs)
}

async function extractVietnamEscape(page: any, needs: WorkItem): Promise<{ includes: string[]; excludes: string[]; itinerary: ItinEntry[] }> {
  const result = { includes: [] as string[], excludes: [] as string[], itinerary: [] as ItinEntry[] }

  // Click "Trip Notes" tab for includes/excludes
  if (needs.needsIncludes || needs.needsExcludes) {
    try {
      const tripNotesTab = page.getByRole("tab", { name: "Trip Notes" })
      if (await tripNotesTab.count() > 0) {
        await tripNotesTab.click()
        await page.waitForTimeout(500)

        const data = await page.evaluate(() => {
          const inc: string[] = []
          const exc: string[] = []

          const h2s = Array.from(document.querySelectorAll("h2"))
          for (const h2 of h2s) {
            const text = h2.textContent.trim().toLowerCase()
            const list = h2.nextElementSibling
            if (!list || list.tagName !== "UL") continue

            const items = Array.from(list.querySelectorAll("li"))
              .map((li: any) => li.textContent.trim())
              .filter((t: string) => t.length > 2 && t.length < 300)

            if (text.match(/inclusion/)) inc.push(...items)
            if (text.match(/exclusion/)) exc.push(...items)
          }

          return { inc, exc }
        })

        if (needs.needsIncludes && data.inc.length > 0) result.includes = data.inc
        if (needs.needsExcludes && data.exc.length > 0) result.excludes = data.exc
      }
    } catch { /* tab not found */ }
  }

  // Click "Full Itinerary" tab for itinerary
  if (needs.needsItinerary) {
    try {
      const itinTab = page.getByRole("tab", { name: "Full Itinerary" })
      if (await itinTab.count() > 0) {
        await itinTab.click()
        await page.waitForTimeout(500)

        const days = await page.evaluate(() => {
          const entries: { day: string; title: string; description: string }[] = []
          // Day panels are in accordion-like structure
          const dayLabels = document.querySelectorAll("[class*='day-label'], .itinerary-day")

          // Fallback: look for h3s with "Day X" or numbered structure
          const panels = document.querySelectorAll("[role='tabpanel'] h3, .itinerary-content h3")
          if (panels.length > 0) {
            for (const h3 of panels) {
              const title = h3.textContent.trim()
              let desc = ""
              let el = h3.nextElementSibling
              while (el && el.tagName !== "H3") {
                if (el.tagName === "P") desc += el.textContent.trim() + " "
                el = el.nextElementSibling
              }
              entries.push({ day: `Stop ${entries.length + 1}`, title, description: desc.trim().slice(0, 500) })
            }
          }

          // Try day number pattern in headings
          if (entries.length === 0) {
            const allH3 = Array.from(document.querySelectorAll("h3"))
            for (const h3 of allH3) {
              const text = h3.textContent.trim()
              if (text.match(/^Day\s*\d/i) || text.match(/^\d{1,2}[:.]\d{2}/)) {
                let desc = ""
                let el = h3.nextElementSibling
                while (el && el.tagName !== "H3" && el.tagName !== "H2") {
                  desc += el.textContent.trim() + " "
                  el = el.nextElementSibling
                }
                entries.push({ day: `Day ${entries.length + 1}`, title: text, description: desc.trim().slice(0, 500) })
              }
            }
          }

          return entries
        })

        if (days.length > 0) result.itinerary = days
      }
    } catch { /* tab not found */ }
  }

  return result
}

// ── Main ───────────────────────────────────────────────────────────────

async function main() {
  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  })

  let updated = 0
  let failed = 0
  let skipped = 0

  for (let i = 0; i < work.length; i++) {
    const w = work[i]
    const pct = `[${i + 1}/${work.length}]`
    const needs = [w.needsIncludes ? "inc" : "", w.needsExcludes ? "exc" : "", w.needsItinerary ? "itin" : ""].filter(Boolean).join(",")

    try {
      const page = await context.newPage()
      await page.goto(w.url, { waitUntil: "domcontentloaded", timeout: 20000 })
      await page.waitForTimeout(1000) // let JS render

      let data: { includes: string[]; excludes: string[]; itinerary: ItinEntry[] }

      if (w.source === "indochina") {
        data = await extractIndochina(page, w)
      } else if (w.source === "vietnamescape") {
        data = await extractVietnamEscape(page, w)
      } else {
        await page.close()
        skipped++
        continue
      }

      await page.close()

      // Merge into results
      const cur = resultMap.get(w.slug)!
      let changed = false
      if (data.includes.length > cur.parsed.includes.length) { cur.parsed.includes = data.includes; changed = true }
      if (data.excludes.length > cur.parsed.excludes.length) { cur.parsed.excludes = data.excludes; changed = true }
      if (data.itinerary.length > cur.parsed.itinerary.length) { cur.parsed.itinerary = data.itinerary; changed = true }

      const found = [
        data.includes.length ? `${data.includes.length} inc` : "",
        data.excludes.length ? `${data.excludes.length} exc` : "",
        data.itinerary.length ? `${data.itinerary.length} itin` : "",
      ].filter(Boolean).join(", ")

      console.log(`${pct} ${w.slug} [${w.source}] need:${needs} -> ${changed ? found || "empty" : "no new"}`)
      if (changed) updated++

    } catch (err: any) {
      console.log(`${pct} ${w.slug} [${w.source}] FAILED: ${err.message.slice(0, 80)}`)
      failed++
    }

    // Save every 20
    if ((i + 1) % 20 === 0) {
      writeFileSync(resultsPath, JSON.stringify([...resultMap.values()], null, 2))
    }

    // Short random delay
    const delay = 300 + Math.random() * 700
    await new Promise((r) => setTimeout(r, delay))
  }

  await browser.close()

  // Final save
  writeFileSync(resultsPath, JSON.stringify([...resultMap.values()], null, 2))

  const final = [...resultMap.values()]
  console.log(`\n-- Final (${final.length} tours) --`)
  console.log(`  Includes: ${final.filter((r) => r.parsed.includes.length > 0).length}`)
  console.log(`  Excludes: ${final.filter((r) => r.parsed.excludes.length > 0).length}`)
  console.log(`  Itinerary: ${final.filter((r) => r.parsed.itinerary.length > 0).length}`)
  console.log(`  Updated: ${updated}, Failed: ${failed}, Skipped: ${skipped}`)
}

main().catch(console.error)
