/**
 * Full Cruise Content Scraper with URL Discovery
 *
 * Discovers cruise detail page URLs via crawl (not just 3 category pages)
 * and scrapes full content including cabin-level data.
 *
 * Usage:
 *   pnpm exec tsx scripts/scrape-cruises-full.ts
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import FirecrawlApp from "@mendable/firecrawl-js"
import { z } from "zod"

// --- Config ---

const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY
if (!FIRECRAWL_API_KEY) {
  console.error("Missing FIRECRAWL_API_KEY in .env.local")
  process.exit(1)
}

const app = new FirecrawlApp({ apiKey: FIRECRAWL_API_KEY })
const outDir = resolve(process.cwd(), "scripts/output")
mkdirSync(outDir, { recursive: true })

// --- Content normalization helpers ---

function normalizeContent(text: string | undefined | null): string {
  if (!text) return ""
  return text
    .replace(/\bHalong\b/g, "Ha Long")
    .replace(/\bhalong\b/g, "ha long")
    .replace(/\bHALONG\b/g, "HA LONG")
    .replace(/\btourists\b/gi, "travelers")
    .replace(/\btourist\b/gi, "traveler")
    .replace(/\bcustomers\b/gi, "guests")
    .replace(/\bcustomer\b/gi, "guest")
}

function normalizeStrings(arr: string[] | undefined | null): string[] {
  if (!arr) return []
  return arr.map((s) => normalizeContent(s))
}

function extractSlugFromUrl(url: string): string {
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname
      .replace(/\/$/, "")
      .replace(/\.html$/, "")
      .split("/")
      .filter(Boolean)
    return parts[parts.length - 1] || url
  } catch {
    return url
  }
}

// --- Category/listing page detection ---

const CRUISE_CATEGORY_PATTERNS = [
  /\/cruise\/?$/, // bare /cruise/
  /\/cruise\/halong-bay-cruises\/?$/, // main category
  /\/cruise\/lan-ha-bay-cruises\/?$/, // sub-category
  /\/cruise\/bai-tu-long-bay-cruises\/?$/, // sub-category
  /\/cruise\/[^/]+-cruises\/?$/, // any *-cruises category
  /\/page\/\d+/, // pagination
  /\?/, // query params (filters, etc.)
]

function isCruiseCategoryPage(url: string): boolean {
  try {
    const path = new URL(url).pathname
    return CRUISE_CATEGORY_PATTERNS.some((pattern) => pattern.test(path))
  } catch {
    return false
  }
}

// --- Location mapping ---

function mapLocation(location: string | undefined | null): string {
  if (!location) return "Ha Long Bay"
  const lower = location.toLowerCase()
  if (lower.includes("lan ha")) return "Lan Ha Bay"
  if (lower.includes("bai tu long")) return "Bai Tu Long Bay"
  return "Ha Long Bay"
}

// --- Zod extraction schema ---

const CruiseDetailSchema = z.object({
  name: z.string().describe("Cruise ship name"),
  description: z.string().optional().describe("Short cruise description"),
  fullDescription: z.string().optional().describe("Full detailed description, multiple paragraphs"),
  duration: z.string().optional().describe("e.g. '2 Days / 1 Night'"),
  location: z.string().optional().describe("Ha Long Bay, Lan Ha Bay, or Bai Tu Long Bay"),
  launchYear: z.number().optional().describe("Year the ship launched"),
  cabinCount: z.number().optional().describe("Total number of cabins"),
  price: z.number().optional().describe("Starting price in USD"),
  rating: z.number().optional().describe("Star rating"),
  reviewCount: z.number().optional().describe("Number of reviews"),
  guests: z.string().optional().describe("Max guests capacity e.g. 'Max 40 guests'"),
  images: z.array(z.string()).optional().describe("All cruise/ship image URLs"),
  cabinTypes: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        images: z.array(z.string()).optional(),
        price: z.number().optional(),
        size: z.string().optional(),
        amenities: z.array(z.string()).optional(),
      }),
    )
    .optional()
    .describe("Cabin categories with details and photos"),
  inclusions: z.array(z.string()).optional().describe("What is included"),
  exclusions: z.array(z.string()).optional().describe("What is not included"),
  itinerary: z
    .array(
      z.object({
        dayTitle: z.string(),
        dayDescription: z.string().optional(),
        activities: z
          .array(
            z.object({
              time: z.string(),
              activity: z.string(),
            }),
          )
          .optional(),
      }),
    )
    .optional()
    .describe("Day-by-day schedule with timed activities"),
})

// --- Scraped cruise type ---

interface ScrapedCruise {
  slug: string
  sourceUrl: string
  name: string
  description: string
  fullDescription: string | null
  duration: string | null
  location: string
  launchYear: number | null
  cabinCount: number | null
  price: number | null
  rating: number | null
  reviewCount: number | null
  guests: string | null
  images: string[]
  cabinTypes: Array<{
    name: string
    description: string
    images: string[]
    price: number | null
    size: string | null
    amenities: string[]
  }>
  inclusions: string[]
  exclusions: string[]
  itinerary: Array<{
    dayTitle: string
    dayDescription: string | null
    activities: Array<{ time: string; activity: string }>
  }>
  rawMarkdown: string | null
}

// --- Helper: check if extraction yielded meaningful data ---

function hasContent(extracted: Record<string, unknown>): boolean {
  const name = extracted.name as string | undefined
  const description = extracted.description as string | undefined
  return Boolean((name && name.length > 3) || (description && description.length > 10))
}

// --- Main scrape function ---

async function scrapeCruises(): Promise<void> {
  console.log("=== Full Cruise Content Scraper ===\n")

  // Step 1: URL Discovery via crawl
  console.log("[Step 1] Discovering cruise detail page URLs via crawl...")
  const crawlResult = await app.crawl("https://www.vietnamescapetours.com/cruise/", {
    limit: 300,
    includePaths: ["/cruise/**"],
    scrapeOptions: { formats: ["links"] },
  })

  // Collect all cruise URLs from crawled pages
  const cruiseUrlSet = new Set<string>()
  // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
  const crawledDocs = (crawlResult as any).data ?? []
  console.log(`  Crawled ${crawledDocs.length} pages`)

  for (const doc of crawledDocs) {
    // The page URL itself might be a detail page
    const pageUrl = doc.metadata?.sourceURL ?? doc.url ?? ""
    if (pageUrl.includes("/cruise/")) {
      cruiseUrlSet.add(pageUrl.replace(/\/$/, ""))
    }

    // Also check links within pages
    // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
    const links: any[] = doc.links ?? []
    for (const link of links) {
      const url = typeof link === "string" ? link : link.url
      if (url?.includes("/cruise/")) {
        cruiseUrlSet.add(url.replace(/\/$/, ""))
      }
    }
  }

  console.log(`  Found ${cruiseUrlSet.size} total cruise-related URLs`)

  // Filter out category/listing pages
  const detailUrls = [...cruiseUrlSet].filter((url) => !isCruiseCategoryPage(url))
  const filtered = cruiseUrlSet.size - detailUrls.length
  console.log(`  Filtered out ${filtered} category pages, ${detailUrls.length} detail pages remain`)

  if (detailUrls.length === 0) {
    console.warn("  WARNING: No cruise detail URLs discovered")
    writeFileSync(
      resolve(outDir, "scraped-cruises-full.json"),
      JSON.stringify({
        scraped_at: new Date().toISOString(),
        source: "vietnamescapetours.com",
        discovery: { urls_found: cruiseUrlSet.size, detail_pages: 0, category_filtered: filtered },
        cruises: [],
      }),
    )
    return
  }

  console.log("  Detail URLs discovered:")
  for (const url of detailUrls) {
    console.log(`    - ${url}`)
  }

  // Step 2: Content Extraction
  console.log(`\n[Step 2] Batch scraping ${detailUrls.length} cruise detail pages...`)
  const batchResult = await app.batchScrape(detailUrls, {
    options: {
      formats: [
        "markdown",
        {
          type: "json" as const,
          // biome-ignore lint/suspicious/noExplicitAny: Zod v4 type not compatible with Firecrawl's v3 ZodTypeAny
          schema: CruiseDetailSchema as any,
          prompt:
            "Extract cruise details. IMPORTANT: Extract ALL cabin types with their individual names, descriptions, images, prices, sizes, and amenities. Extract the full itinerary with timed activities for each day. For 'location', specify whether it's Ha Long Bay, Lan Ha Bay, or Bai Tu Long Bay. For 'images', extract all cruise/ship image URLs on the page.",
        },
      ],
    },
  })

  const results = batchResult.data ?? []
  console.log(`  Received ${results.length} results`)

  const cruises: ScrapedCruise[] = []
  let successful = 0
  let empty = 0

  for (const item of results) {
    // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
    const doc = item as any
    // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
    const extracted: any = doc.json ?? doc.extract ?? {}
    const sourceUrl = doc.metadata?.sourceURL ?? doc.url ?? ""
    const slug = extractSlugFromUrl(sourceUrl)
    const jsonEmpty = !hasContent(extracted)

    const cruise: ScrapedCruise = {
      slug,
      sourceUrl,
      name: normalizeContent(extracted.name),
      description: normalizeContent(extracted.description),
      fullDescription: normalizeContent(extracted.fullDescription) || null,
      duration: normalizeContent(extracted.duration) || null,
      location: mapLocation(extracted.location),
      launchYear: extracted.launchYear ?? null,
      cabinCount: extracted.cabinCount ?? null,
      price: extracted.price ?? null,
      rating: extracted.rating ?? null,
      reviewCount: extracted.reviewCount ?? null,
      guests: normalizeContent(extracted.guests) || null,
      images: extracted.images ?? [],
      cabinTypes: (extracted.cabinTypes ?? []).map(
        // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
        (c: any) => ({
          name: normalizeContent(c.name),
          description: normalizeContent(c.description),
          images: c.images ?? [],
          price: c.price ?? null,
          size: c.size ?? null,
          amenities: normalizeStrings(c.amenities),
        }),
      ),
      inclusions: normalizeStrings(extracted.inclusions),
      exclusions: normalizeStrings(extracted.exclusions),
      itinerary: (extracted.itinerary ?? []).map(
        // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
        (day: any) => ({
          dayTitle: normalizeContent(day.dayTitle),
          dayDescription: normalizeContent(day.dayDescription) || null,
          activities: (day.activities ?? []).map(
            // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
            (a: any) => ({
              time: normalizeContent(a.time),
              activity: normalizeContent(a.activity),
            }),
          ),
        }),
      ),
      rawMarkdown: jsonEmpty ? (doc.markdown ?? null) : null,
    }

    cruises.push(cruise)
    if (jsonEmpty) {
      empty++
      console.log(`    EMPTY JSON: ${slug} (markdown saved)`)
    } else {
      successful++
      const cabinInfo = cruise.cabinTypes.length ? ` (${cruise.cabinTypes.length} cabin types)` : ""
      console.log(`    OK: ${cruise.name || slug}${cabinInfo}`)
    }
  }

  // Write output
  const output = {
    scraped_at: new Date().toISOString(),
    source: "vietnamescapetours.com",
    discovery: {
      urls_found: cruiseUrlSet.size,
      detail_pages: detailUrls.length,
      category_filtered: filtered,
    },
    cruises,
  }

  const outputPath = resolve(outDir, "scraped-cruises-full.json")
  writeFileSync(outputPath, JSON.stringify(output, null, 2))

  console.log(`\n=== Summary ===`)
  console.log(`URLs discovered: ${cruiseUrlSet.size} total, ${detailUrls.length} detail pages`)
  console.log(
    `Extraction: ${successful}/${results.length} successful, ${empty} empty (markdown saved)`,
  )
  console.log(`Cruises with cabin data: ${cruises.filter((c) => c.cabinTypes.length > 0).length}`)
  console.log(`Output: ${outputPath}`)
}

// --- Entrypoint ---

scrapeCruises().catch((err) => {
  console.error(err)
  process.exit(1)
})
