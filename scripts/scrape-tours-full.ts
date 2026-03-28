/**
 * Full Tour Content Scraper
 *
 * Scrapes all tour detail pages from Indochina Today Travel and Vietnam Escape Tours
 * with structured JSON extraction + markdown fallback.
 *
 * Usage:
 *   pnpm exec tsx scripts/scrape-tours-full.ts                    # scrape all sources
 *   pnpm exec tsx scripts/scrape-tours-full.ts --source indochina # one source only
 *   pnpm exec tsx scripts/scrape-tours-full.ts --source vietnamescape
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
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

// --- Category page filter patterns (from smart-match-tours.ts logic) ---

const CATEGORY_PATTERNS = [
  /\/tours\/?$/,
  /\/tours\/vietnam-tours\/?$/,
  /\/tours\/[^/]+-tours\/?$/,
  /\/tours\/page\/\d+/,
  /\/category\//,
  /\/tag\//,
  /\?/,
]

function isCategoryPage(url: string): boolean {
  try {
    const path = new URL(url).pathname
    return CATEGORY_PATTERNS.some((pattern) => pattern.test(path))
  } catch {
    return false
  }
}

// --- Zod extraction schema ---

const TourDetailSchema = z.object({
  name: z.string().describe("Full tour name"),
  price: z.number().optional().describe("Price in USD"),
  durationDays: z.number().optional().describe("Number of days"),
  durationString: z.string().optional().describe("Duration e.g. '5 Days / 4 Nights'"),
  description: z.string().optional().describe("Short description, 1-3 sentences"),
  highlights: z.array(z.string()).optional().describe("Key highlights or features"),
  includes: z.array(z.string()).optional().describe("What is included"),
  excludes: z.array(z.string()).optional().describe("What is NOT included"),
  images: z.array(z.string()).optional().describe("All image URLs on the page"),
  itinerary: z
    .array(
      z.object({
        dayNumber: z.number(),
        title: z.string(),
        description: z.string(),
        meals: z.string().optional(),
        accommodation: z.string().optional(),
      }),
    )
    .optional()
    .describe("Day-by-day itinerary"),
  groupSize: z.string().optional().describe("Group size range"),
  rating: z.number().optional().describe("Star rating out of 5"),
  reviewCount: z.number().optional().describe("Number of reviews"),
})

// --- Scrape result type ---

interface ScrapedTour {
  source: "indochina" | "vietnamescape"
  slug: string
  sourceUrl: string
  name: string
  price: number | null
  durationDays: number | null
  durationString: string | null
  description: string
  highlights: string[]
  includes: string[]
  excludes: string[]
  images: string[]
  itinerary: Array<{
    dayNumber: number
    title: string
    description: string
    meals?: string
    accommodation?: string
  }>
  groupSize: string | null
  rating: number | null
  reviewCount: number | null
  rawMarkdown: string | null
}

// --- Helper: check if extraction yielded meaningful data ---

function hasContent(extracted: Record<string, unknown>): boolean {
  const name = extracted.name as string | undefined
  const description = extracted.description as string | undefined
  const highlights = extracted.highlights as string[] | undefined
  return Boolean(
    (name && name.length > 3) || (description && description.length > 10) || highlights?.length,
  )
}

// --- Helper: process a single scrape result ---

// biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
function processResult(item: any, source: "indochina" | "vietnamescape"): ScrapedTour {
  const extracted = item.json ?? item.extract ?? {}
  const sourceUrl = item.metadata?.sourceURL ?? item.url ?? ""
  const slug = extractSlugFromUrl(sourceUrl)
  const jsonEmpty = !hasContent(extracted)

  return {
    source,
    slug,
    sourceUrl,
    name: normalizeContent(extracted.name),
    price: extracted.price ?? null,
    durationDays: extracted.durationDays ?? null,
    durationString: normalizeContent(extracted.durationString) || null,
    description: normalizeContent(extracted.description),
    highlights: normalizeStrings(extracted.highlights),
    includes: normalizeStrings(extracted.includes),
    excludes: normalizeStrings(extracted.excludes),
    images: extracted.images ?? [],
    itinerary: (extracted.itinerary ?? []).map(
      // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
      (day: any) => ({
        dayNumber: day.dayNumber,
        title: normalizeContent(day.title),
        description: normalizeContent(day.description),
        meals: day.meals ? normalizeContent(day.meals) : undefined,
        accommodation: day.accommodation ? normalizeContent(day.accommodation) : undefined,
      }),
    ),
    groupSize: normalizeContent(extracted.groupSize) || null,
    rating: extracted.rating ?? null,
    reviewCount: extracted.reviewCount ?? null,
    rawMarkdown: jsonEmpty ? (item.markdown ?? null) : null,
  }
}

// --- Source 1: Indochina Today Travel ---

async function scrapeIndochina(): Promise<{
  tours: ScrapedTour[]
  stats: { total_urls: number; successful: number; empty: number }
}> {
  console.log("\n[1/2] Scraping indochinatodaytravel.com tours...")

  // Try to read existing URL list first
  let productUrls: string[] = []
  try {
    const existing = JSON.parse(readFileSync(resolve(outDir, "scraped-indochina.json"), "utf-8"))
    productUrls = (existing.tours ?? [])
      // biome-ignore lint/suspicious/noExplicitAny: reading untyped JSON
      .map((t: any) => t.sourceUrl as string)
      .filter(Boolean)
    console.log(`  Loaded ${productUrls.length} URLs from existing scraped-indochina.json`)
  } catch {
    console.log("  No existing URL list found, will crawl to discover URLs...")
  }

  // If no existing URLs, discover via crawl
  if (productUrls.length === 0) {
    console.log("  Crawling category pages to discover product URLs...")
    const crawlResult = await app.crawl(
      "https://indochinatodaytravel.com/product-category/vietnam-daily-tours/",
      {
        limit: 200,
        includePaths: ["/product-category/vietnam-daily-tours/*", "/product/*"],
        scrapeOptions: { formats: ["links"] },
      },
    )

    const productUrlSet = new Set<string>()
    // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
    const crawledDocs = (crawlResult as any).data ?? []
    for (const doc of crawledDocs) {
      // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
      const links: any[] = doc.links ?? []
      for (const link of links) {
        const url = typeof link === "string" ? link : link.url
        if (url?.includes("/product/")) {
          productUrlSet.add(`${url.replace(/\/$/, "")}/`)
        }
      }
    }
    productUrls = [...productUrlSet].filter((url) => url.includes("/product/"))
    console.log(`  Discovered ${productUrls.length} product URLs via crawl`)
  }

  if (productUrls.length === 0) {
    console.warn("  WARNING: No product URLs found")
    return { tours: [], stats: { total_urls: 0, successful: 0, empty: 0 } }
  }

  console.log(`  Batch scraping ${productUrls.length} tour pages...`)
  const batchResult = await app.batchScrape(productUrls, {
    options: {
      formats: [
        "markdown",
        {
          type: "json" as const,
          // biome-ignore lint/suspicious/noExplicitAny: Zod v4 type not compatible with Firecrawl's v3 ZodTypeAny
          schema: TourDetailSchema as any,
          prompt:
            "Extract tour product details. For 'price', extract the numeric price value in USD. For 'durationDays', extract just the number of days. For 'highlights', extract bullet points or feature items. For 'itinerary', extract each day's schedule with day number, title, description, meals, and accommodation. For 'groupSize', extract the group size range. For 'images', extract all visible product/tour image URLs. For 'rating', extract star rating out of 5. For 'reviewCount', extract the number of reviews.",
        },
      ],
    },
  })

  const results = batchResult.data ?? []
  console.log(`  Received ${results.length} results`)

  const tours: ScrapedTour[] = []
  let successful = 0
  let empty = 0

  for (const item of results) {
    const tour = processResult(item, "indochina")
    tours.push(tour)
    if (tour.rawMarkdown) {
      empty++
      console.log(`    EMPTY JSON: ${tour.slug} (markdown saved)`)
    } else {
      successful++
    }
  }

  console.log(
    `  Summary: ${successful}/${results.length} extracted successfully, ${empty} had empty JSON (markdown saved)`,
  )

  return { tours, stats: { total_urls: productUrls.length, successful, empty } }
}

// --- Source 2: Vietnam Escape Tours ---

async function scrapeVietnamEscape(): Promise<{
  tours: ScrapedTour[]
  stats: { total_urls: number; successful: number; empty: number }
}> {
  console.log("\n[2/2] Scraping vietnamescapetours.com tours...")

  // Try to read existing URL list
  let tourUrls: string[] = []
  try {
    const existing = JSON.parse(
      readFileSync(resolve(outDir, "scraped-vietnamescape-tours.json"), "utf-8"),
    )
    tourUrls = (existing.tours ?? [])
      // biome-ignore lint/suspicious/noExplicitAny: reading untyped JSON
      .map((t: any) => t.sourceUrl as string)
      .filter(Boolean)
    console.log(`  Loaded ${tourUrls.length} URLs from existing scraped-vietnamescape-tours.json`)
  } catch {
    console.log("  No existing URL list found, will discover via map...")
  }

  // If no existing URLs, discover via map
  if (tourUrls.length === 0) {
    console.log("  Discovering tour URLs via map()...")
    const mapResult = await app.map("https://www.vietnamescapetours.com/tours", { limit: 200 })
    const allUrls: string[] = (mapResult.links ?? []).map((item) =>
      typeof item === "string" ? item : item.url,
    )
    tourUrls = allUrls.filter((url) => {
      try {
        const path = new URL(url).pathname
        return path.startsWith("/tours/") && path.split("/").filter(Boolean).length >= 2
      } catch {
        return false
      }
    })
    console.log(`  Discovered ${tourUrls.length} tour URLs`)
  }

  // Filter out category pages
  const beforeFilter = tourUrls.length
  tourUrls = tourUrls.filter((url) => !isCategoryPage(url))
  const filtered = beforeFilter - tourUrls.length
  if (filtered > 0) {
    console.log(`  Filtered out ${filtered} category pages, ${tourUrls.length} detail pages remain`)
  }

  if (tourUrls.length === 0) {
    console.warn("  WARNING: No tour detail URLs found")
    return { tours: [], stats: { total_urls: 0, successful: 0, empty: 0 } }
  }

  console.log(`  Batch scraping ${tourUrls.length} tour pages...`)
  const batchResult = await app.batchScrape(tourUrls, {
    options: {
      formats: [
        "markdown",
        {
          type: "json" as const,
          // biome-ignore lint/suspicious/noExplicitAny: Zod v4 type not compatible with Firecrawl's v3 ZodTypeAny
          schema: TourDetailSchema as any,
          prompt:
            "Extract tour details. For 'price', extract the numeric price value in USD. For 'durationDays', extract just the number of days. For 'durationString', extract the full duration string like '5 Days / 4 Nights'. For 'highlights', extract bullet points or feature items. For 'itinerary', extract each day's schedule with day number, title, description, meals, and accommodation. For 'includes', extract what is included. For 'excludes', extract what is not included. For 'images', extract all tour image URLs.",
        },
      ],
    },
  })

  const results = batchResult.data ?? []
  console.log(`  Received ${results.length} results`)

  const tours: ScrapedTour[] = []
  let successful = 0
  let empty = 0

  for (const item of results) {
    const tour = processResult(item, "vietnamescape")
    tours.push(tour)
    if (tour.rawMarkdown) {
      empty++
      console.log(`    EMPTY JSON: ${tour.slug} (markdown saved)`)
    } else {
      successful++
    }
  }

  console.log(
    `  Summary: ${successful}/${results.length} extracted successfully, ${empty} had empty JSON (markdown saved)`,
  )

  return { tours, stats: { total_urls: tourUrls.length, successful, empty } }
}

// --- CLI entrypoint ---

async function main() {
  const args = process.argv.slice(2)
  const sourceIdx = args.indexOf("--source")
  const source = sourceIdx >= 0 ? args[sourceIdx + 1] : "all"

  const validSources = ["indochina", "vietnamescape", "all"]
  if (!validSources.includes(source)) {
    console.error(`Invalid --source: "${source}". Valid: ${validSources.join(", ")}`)
    process.exit(1)
  }

  console.log(`Starting full tour scrape -- source: ${source}`)
  console.log(`Output directory: ${outDir}`)
  const startTime = Date.now()

  const allTours: ScrapedTour[] = []
  const sources: Record<string, { total_urls: number; successful: number; empty: number }> = {}

  if (source === "indochina" || source === "all") {
    const result = await scrapeIndochina()
    allTours.push(...result.tours)
    sources.indochina = result.stats
  }

  // 1-second delay between source batches
  if (source === "all") {
    console.log("\n  Waiting 1 second between sources...")
    await new Promise((r) => setTimeout(r, 1000))
  }

  if (source === "vietnamescape" || source === "all") {
    const result = await scrapeVietnamEscape()
    allTours.push(...result.tours)
    sources.vietnamescape = result.stats
  }

  const output = {
    scraped_at: new Date().toISOString(),
    sources,
    tours: allTours,
  }

  const outputPath = resolve(outDir, "scraped-tours-full.json")
  writeFileSync(outputPath, JSON.stringify(output, null, 2))

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log(`\nDone in ${duration}s`)
  console.log(`Total tours: ${allTours.length}`)
  console.log(`Output: ${outputPath}`)
  for (const [name, stats] of Object.entries(sources)) {
    console.log(
      `  ${name}: ${stats.successful}/${stats.total_urls} extracted, ${stats.empty} empty`,
    )
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
