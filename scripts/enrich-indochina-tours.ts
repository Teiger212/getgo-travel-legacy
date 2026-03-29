/**
 * Indochina Tour Enrichment Script
 *
 * Extracts missing includes, excludes, itinerary, and highlights from
 * indochinatodaytravel.com product pages via Playwright evaluate.
 * Only patches fields that are currently empty in Sanity.
 *
 * Usage:
 *   pnpm exec tsx scripts/enrich-indochina-tours.ts                          # Extract + patch staging
 *   pnpm exec tsx scripts/enrich-indochina-tours.ts --dry-run                # Extract only
 *   pnpm exec tsx scripts/enrich-indochina-tours.ts --dataset production --confirm
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI args ---

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const confirmed = args.includes("--confirm")

if (dataset === "production" && !confirmed) {
  console.error("WARNING: --dataset production requires --confirm")
  process.exit(1)
}

// --- Config ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const ENRICHMENT_PATH = resolve(OUT_DIR, "indochina-tour-enrichment.json")
const PAGE_DELAY_MS = 2000

// --- Types ---

interface TourEnrichment {
  slug: string
  sourceUrl: string
  extractedAt: string
  includes: string[]
  excludes: string[]
  itinerary: { dayNumber: number; title: string; description: string; meals: string }[]
  highlights: string[]
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type SanityRecord = Record<string, any>

// --- Content normalization ---

function normalizeContent(text: string): string {
  return text
    .replace(/\bHalong\b/g, "Ha Long")
    .replace(/\bhalong\b/g, "ha long")
    .replace(/\bHALONG\b/g, "HA LONG")
    .replace(/\btourists\b/gi, "travelers")
    .replace(/\btourist\b/gi, "traveler")
    .replace(/\bcustomers\b/gi, "guests")
    .replace(/\bcustomer\b/gi, "guest")
}

// --- Helpers ---

function delay(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

function loadEnrichmentData(): TourEnrichment[] {
  if (!existsSync(ENRICHMENT_PATH)) return []
  return JSON.parse(readFileSync(ENRICHMENT_PATH, "utf-8")).results ?? []
}

function saveEnrichmentData(results: TourEnrichment[]): void {
  writeFileSync(
    ENRICHMENT_PATH,
    JSON.stringify({ updatedAt: new Date().toISOString(), results }, null, 2),
  )
}

// --- Playwright extraction (runs in browser) ---

function extractIndochinaTourData(): {
  includes: string[]
  excludes: string[]
  itinerary: { dayNumber: number; title: string; description: string; meals: string }[]
  highlights: string[]
} {
  const body = document.body.innerText

  // Find includes/excludes by scanning bold/strong headings
  const allStrongs = document.querySelectorAll("strong, b")

  function extractListAfterHeading(heading: Element): string[] {
    // Walk siblings after the heading's parent to find a list
    let el = heading.closest("p, div, li")?.nextElementSibling
    const items: string[] = []
    while (el) {
      // Stop at next bold heading or major section break
      const hasStrong = el.querySelector("strong, b, h2, h3")
      if (hasStrong && items.length > 0) break

      const lis = el.querySelectorAll("li")
      if (lis.length > 0) {
        for (const li of lis) {
          const t = (li.textContent || "").trim()
          if (t && t.length > 2 && t.length < 300) items.push(t)
        }
        break
      }

      // Also try <p> or <br>-separated items
      const text = (el.textContent || "").trim()
      if (text && text.length > 2 && text.length < 300) {
        // Split by line breaks if multiple items in one element
        const lines = text
          .split(/\n|<br\s*\/?>/)
          .map((l: string) => l.trim())
          .filter((l: string) => l.length > 2)
        items.push(...lines)
      }

      el = el.nextElementSibling
    }
    return items
  }

  let includes: string[] = []
  let excludes: string[] = []

  for (const strong of allStrongs) {
    const text = (strong.textContent || "").trim().toLowerCase()
    if (
      (text.includes("include") || text.includes("inclusion")) &&
      !text.includes("not include") &&
      !text.includes("exclude")
    ) {
      if (includes.length === 0) includes = extractListAfterHeading(strong)
    }
    if (text.includes("exclude") || text.includes("not include") || text.includes("exclusion")) {
      if (excludes.length === 0) excludes = extractListAfterHeading(strong)
    }
  }

  // Itinerary - look for "Day N:" patterns in headings or bold text
  const itinerary: { dayNumber: number; title: string; description: string; meals: string }[] = []
  const dayPattern = /^Day\s+(\d+)\s*[:\-–—]\s*(.*)/i

  // Check h2/h3/h4 and strong elements
  const dayHeadings = Array.from(
    document.querySelectorAll("h2, h3, h4, strong, b"),
  ).filter((el) => dayPattern.test((el.textContent || "").trim()))

  for (const heading of dayHeadings) {
    const match = (heading.textContent || "").trim().match(dayPattern)
    if (!match) continue

    const dayNumber = parseInt(match[1])
    const title = match[2].trim()

    // Already have this day?
    if (itinerary.some((d) => d.dayNumber === dayNumber)) continue

    // Get description from following content
    let desc = ""
    let meals = ""
    let el = heading.closest("p, div, li")?.nextElementSibling
    const descParts: string[] = []

    for (let i = 0; i < 10 && el; i++) {
      const elText = (el.textContent || "").trim()

      // Stop at next day heading
      if (dayPattern.test(elText)) break
      // Stop at include/exclude sections
      if (/\b(include|exclude|inclusion|exclusion)\b/i.test(elText) && elText.length < 30) break

      // Check for meals
      const mealsMatch = elText.match(/meals?\s*[:\-–]\s*(.*)/i)
      if (mealsMatch) {
        meals = mealsMatch[1].trim()
      } else if (elText.length > 5 && elText.length < 2000) {
        descParts.push(elText)
      }

      el = el.nextElementSibling
    }

    desc = descParts.join(" ").slice(0, 500)
    itinerary.push({ dayNumber, title, description: desc, meals })
  }

  // Highlights - look for a "Highlights" section
  let highlights: string[] = []
  for (const strong of allStrongs) {
    const text = (strong.textContent || "").trim().toLowerCase()
    if (text.includes("highlight")) {
      highlights = extractListAfterHeading(strong)
      break
    }
  }
  // Also check h2/h3
  if (highlights.length === 0) {
    const highlightH = Array.from(document.querySelectorAll("h2, h3")).find((h) =>
      h.textContent?.toLowerCase().includes("highlight"),
    )
    if (highlightH) {
      const parent = highlightH.closest("div")
      if (parent) {
        highlights = Array.from(parent.querySelectorAll("li"))
          .map((li) => (li.textContent || "").trim())
          .filter(Boolean)
      }
    }
  }

  return { includes, excludes, itinerary, highlights }
}

// --- Main ---

async function main(): Promise<void> {
  console.log("=== Indochina Tour Enrichment ===\n")
  console.log(`Dataset: ${dataset}`)
  if (dryRun) console.log("Mode: DRY RUN")

  // Find indochina tours with gaps
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const apiToken = process.env.SANITY_API_TOKEN
  if (!projectId || !apiToken) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN")
    process.exit(1)
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    token: apiToken,
    useCdn: false,
  })

  // Query for indochina tours with any missing fields
  const toursWithGaps: SanityRecord[] = await client.fetch(
    `*[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))
      && string::startsWith(tour._ref, "imported-tour-indochina-")
      && (
        !defined(includes) || count(includes) == 0
        || !defined(excludes) || count(excludes) == 0
        || !defined(itinerary) || count(itinerary) == 0
        || !defined(highlights) || count(highlights) == 0
      )
    ]{
      _id,
      "slug": tour->slug.current,
      "hasHighlights": defined(highlights) && count(highlights) > 0,
      "hasItinerary": defined(itinerary) && count(itinerary) > 0,
      "hasIncludes": defined(includes) && count(includes) > 0,
      "hasExcludes": defined(excludes) && count(excludes) > 0
    }`,
  )

  console.log(`Tours with gaps: ${toursWithGaps.length}\n`)

  if (toursWithGaps.length === 0) {
    console.log("All indochina tours are fully populated. Nothing to do.")
    return
  }

  // Load source URLs from scraped data
  const scrapedData = JSON.parse(readFileSync("scripts/output/scraped-tours-full.json", "utf-8"))
  const indoTours = scrapedData.tours.filter(
    (t: SanityRecord) => t.source === "indochina",
  )
  const slugToUrl = new Map<string, string>()
  for (const t of indoTours) {
    if (t.slug && t.sourceUrl) slugToUrl.set(t.slug, t.sourceUrl)
  }

  // Match gaps to source URLs
  const toEnrich: { id: string; slug: string; url: string; gaps: string[] }[] = []
  for (const tour of toursWithGaps) {
    const url = slugToUrl.get(tour.slug)
    if (!url) continue
    const gaps: string[] = []
    if (!tour.hasIncludes) gaps.push("includes")
    if (!tour.hasExcludes) gaps.push("excludes")
    if (!tour.hasItinerary) gaps.push("itinerary")
    if (!tour.hasHighlights) gaps.push("highlights")
    toEnrich.push({ id: tour._id, slug: tour.slug, url, gaps })
  }

  console.log(`Matched to source URLs: ${toEnrich.length}/${toursWithGaps.length}`)
  console.log(`Unmatched: ${toursWithGaps.length - toEnrich.length}\n`)

  if (toEnrich.length === 0) {
    console.log("No tours matched to source URLs.")
    return
  }

  // Load existing results for resume
  let results = loadEnrichmentData()
  const existingSlugs = new Set(results.map((r) => r.slug))
  const remaining = toEnrich.filter((t) => !existingSlugs.has(t.slug))

  console.log(
    `Extracting ${remaining.length} remaining (${existingSlugs.size} already done)...\n`,
  )

  if (remaining.length === 0 && !dryRun) {
    console.log("All already extracted. Skipping to patch.\n")
  } else if (remaining.length > 0) {
    // Launch Playwright
    const { chromium } = await import("playwright")
    const browser = await chromium.launch({ headless: true })
    const page = await browser.newPage()

    let successful = 0
    let failed = 0

    try {
      for (let i = 0; i < remaining.length; i++) {
        const { slug, url, gaps } = remaining[i]
        process.stdout.write(`  [${i + 1}/${remaining.length}] ${slug} (${gaps.join(",")})... `)

        if (dryRun) {
          console.log("SKIP (dry run)")
          continue
        }

        try {
          await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 })
          await delay(1000)

          const data = await page.evaluate(extractIndochinaTourData)

          const entry: TourEnrichment = {
            slug,
            sourceUrl: url,
            extractedAt: new Date().toISOString(),
            includes: data.includes.map(normalizeContent),
            excludes: data.excludes.map(normalizeContent),
            itinerary: data.itinerary.map((d) => ({
              ...d,
              title: normalizeContent(d.title),
              description: normalizeContent(d.description),
            })),
            highlights: data.highlights.map(normalizeContent),
          }

          results.push(entry)
          successful++

          console.log(
            `OK (inc:${data.includes.length} exc:${data.excludes.length} itin:${data.itinerary.length} hi:${data.highlights.length})`,
          )
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          console.log(`FAILED: ${msg}`)
          failed++
        }

        // Save after each page
        saveEnrichmentData(results)

        if (i < remaining.length - 1) await delay(PAGE_DELAY_MS)
      }
    } finally {
      await browser.close()
    }

    console.log(`\nExtracted: ${successful}, Failed: ${failed}`)
  }

  if (dryRun) {
    console.log("\nDry run complete.")
    return
  }

  // Patch Sanity
  console.log("\n--- Patching Sanity ---\n")

  results = loadEnrichmentData()
  let patched = 0
  let skipped = 0

  for (const data of results) {
    const tour = toEnrich.find((t) => t.slug === data.slug)
    if (!tour) continue

    // biome-ignore lint/suspicious/noExplicitAny: building dynamic patch
    const patch: Record<string, any> = {}
    const notes: string[] = []

    if (tour.gaps.includes("includes") && data.includes.length > 0) {
      patch.includes = data.includes
      notes.push(`${data.includes.length} includes`)
    }
    if (tour.gaps.includes("excludes") && data.excludes.length > 0) {
      patch.excludes = data.excludes
      notes.push(`${data.excludes.length} excludes`)
    }
    if (tour.gaps.includes("itinerary") && data.itinerary.length > 0) {
      patch.itinerary = data.itinerary.map((d, i) => ({
        _key: `day-${i}`,
        _type: "day",
        dayNumber: d.dayNumber,
        title: d.title,
        description: d.description,
        meals: d.meals || undefined,
      }))
      notes.push(`${data.itinerary.length} day itinerary`)
    }
    if (tour.gaps.includes("highlights") && data.highlights.length > 0) {
      patch.highlights = data.highlights
      notes.push(`${data.highlights.length} highlights`)
    }

    if (Object.keys(patch).length > 0) {
      try {
        await client.patch(tour.id).set(patch).commit()
        patched++
        console.log(`  Patched: ${data.slug} (${notes.join(", ")})`)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error(`  ERROR: ${data.slug}: ${msg}`)
      }
    } else {
      skipped++
    }
  }

  console.log(`\n=== Complete ===`)
  console.log(`Patched: ${patched}`)
  console.log(`Skipped: ${skipped} (no extractable data)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
