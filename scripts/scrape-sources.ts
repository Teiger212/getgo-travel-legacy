/**
 * Content Source Scraper — Phase 5 Content Sourcing
 *
 * Scrapes three content sources using Firecrawl SDK and writes structured JSON
 * to scripts/output/ for downstream ingestion into Sanity CMS.
 *
 * Sources:
 *   1. indochinatodaytravel.com — new daily tours
 *   2. vietnamescapetours.com/tours — tour enrichment data
 *   3. vietnamescapetours.com/cruise/halong-bay-cruises — cruise enrichment data
 *
 * Usage:
 *   pnpm exec tsx scripts/scrape-sources.ts                          # scrape all sources
 *   pnpm exec tsx scripts/scrape-sources.ts --source indochina       # scrape one source
 *   pnpm exec tsx scripts/scrape-sources.ts --source vietnamescape-tours
 *   pnpm exec tsx scripts/scrape-sources.ts --source vietnamescape-cruises
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import FirecrawlApp from "@mendable/firecrawl-js"
import { z } from "zod"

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

// --- Zod extraction schemas ---

const TourExtractSchema = z.object({
  name: z.string().describe("The full product/tour name"),
  price: z.number().optional().describe("Price in USD as a number"),
  durationDays: z.number().optional().describe("Duration in number of days"),
  description: z.string().optional().describe("Short description of the tour"),
  highlights: z.array(z.string()).optional().describe("Key highlights or features of the tour"),
  includes: z.array(z.string()).optional().describe("What is included in the tour price"),
  excludes: z.array(z.string()).optional().describe("What is NOT included in the tour price"),
  images: z.array(z.string()).optional().describe("URLs of tour images"),
  itinerary: z
    .array(
      z.object({
        dayNumber: z.number(),
        title: z.string(),
        description: z.string(),
      }),
    )
    .optional()
    .describe("Day-by-day itinerary"),
  groupSize: z.string().optional().describe('Group size info e.g. "2-15 travelers"'),
  rating: z.number().optional().describe("Star rating out of 5"),
  categories: z.array(z.string()).optional().describe("Tour categories or tags"),
})

const TourEnrichExtractSchema = z.object({
  name: z.string().describe("The full tour name"),
  description: z.string().optional().describe("Tour description"),
  highlights: z.array(z.string()).optional().describe("Key highlights"),
  includes: z.array(z.string()).optional().describe("What is included"),
  excludes: z.array(z.string()).optional().describe("What is not included"),
  images: z.array(z.string()).optional().describe("Image URLs"),
})

const CruiseEnrichExtractSchema = z.object({
  name: z.string().describe("The cruise name"),
  description: z.string().optional().describe("Cruise description"),
  cabinTypes: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        images: z.array(z.string()).optional(),
        price: z.number().optional(),
      }),
    )
    .optional()
    .describe("Cabin types with details"),
  includes: z.array(z.string()).optional().describe("What is included"),
  excludes: z.array(z.string()).optional().describe("What is not included"),
  images: z.array(z.string()).optional().describe("Image URLs"),
})

// --- Slug extraction helper ---

function extractSlugFromUrl(url: string): string {
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname.replace(/\/$/, "").split("/").filter(Boolean)
    return parts[parts.length - 1] || url
  } catch {
    return url
  }
}

// --- Source 1: indochinatodaytravel.com ---

async function scrapeIndochina() {
  console.log("\n[1/3] Scraping indochinatodaytravel.com daily tours...")

  try {
    // Use crawl to discover product URLs — map() only surfaces category pages,
    // not individual product pages on this WooCommerce site
    console.log("  Crawling category pages to discover product URLs...")
    const crawlResult = await app.crawl(
      "https://indochinatodaytravel.com/product-category/vietnam-daily-tours/",
      {
        limit: 200,
        includePaths: [
          "/product-category/vietnam-daily-tours/*",
          "/product-category/vietnam-daily-tours/*/",
          "/product/*",
        ],
        scrapeOptions: { formats: ["links"] },
      },
    )

    // Collect all product URLs from all crawled pages' link lists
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

    const allUrls = crawledDocs.map(
      // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
      (doc: any) => doc.metadata?.sourceURL ?? doc.url ?? "",
    )
    console.log(`  Crawled ${allUrls.length} category pages`)

    // Filter to product pages only (exclude category, tag, cart, checkout pages)
    const productUrls = [...productUrlSet].filter((url) => url.includes("/product/"))
    console.log(`  Discovered ${productUrls.length} product URLs`)

    if (productUrls.length === 0) {
      console.warn("  WARNING: No product URLs found — check site structure")
      writeFileSync(
        resolve(outDir, "scraped-indochina.json"),
        JSON.stringify({ tours: [] }, null, 2),
      )
      return
    }

    console.log(`  Batch scraping ${productUrls.length} product pages...`)
    const batchResult = await app.batchScrape(productUrls, {
      options: {
        formats: [
          {
            type: "json" as const,
            // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK types expect Zod v3, incompatible with Zod v4
            schema: TourExtractSchema as any,
            prompt:
              "Extract tour product details. For 'price', extract the numeric price value in USD. For 'durationDays', extract just the number of days. For 'highlights', extract bullet points or feature items. For 'itinerary', extract each day's schedule. For 'groupSize', extract the group size range (e.g. '2-15 travelers'). For 'images', extract all visible product/tour image URLs.",
          },
        ],
      },
    })

    const results = batchResult.data ?? []
    console.log(`  Scraped ${results.length} products`)

    // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped document data
    const tours = results.map((item: any) => {
      const extracted = item.json ?? item.extract ?? {}
      const slug = extractSlugFromUrl(item.metadata?.sourceURL ?? item.url ?? "")
      return {
        slug,
        sourceUrl: item.metadata?.sourceURL ?? item.url ?? "",
        name: normalizeContent(extracted.name),
        price: extracted.price,
        durationDays: extracted.durationDays,
        description: normalizeContent(extracted.description),
        highlights: normalizeStrings(extracted.highlights),
        includes: normalizeStrings(extracted.includes),
        excludes: normalizeStrings(extracted.excludes),
        images: extracted.images ?? [],
        // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
        itinerary: (extracted.itinerary ?? []).map((day: any) => ({
          dayNumber: day.dayNumber,
          title: normalizeContent(day.title),
          description: normalizeContent(day.description),
        })),
        groupSize: normalizeContent(extracted.groupSize),
        rating: extracted.rating,
        categories: extracted.categories ?? [],
      }
    })

    const output = {
      scraped_at: new Date().toISOString(),
      source: "indochinatodaytravel.com",
      tours,
    }
    writeFileSync(resolve(outDir, "scraped-indochina.json"), JSON.stringify(output, null, 2))
    console.log(`  Written to scripts/output/scraped-indochina.json (${tours.length} tours)`)
  } catch (err) {
    console.error("  ERROR scraping indochina:", err)
  }
}

// --- Source 2: vietnamescapetours.com/tours ---

async function scrapeVietnamEscapeTours() {
  console.log("\n[2/3] Scraping vietnamescapetours.com tours...")

  try {
    console.log("  Discovering tour URLs via map()...")
    const mapResult = await app.map("https://www.vietnamescapetours.com/tours", { limit: 200 })

    const allUrls: string[] = (mapResult.links ?? []).map((item) =>
      typeof item === "string" ? item : item.url,
    )
    console.log(`  Discovered ${allUrls.length} URLs total`)
    console.log("  Sample URLs:", allUrls.slice(0, 5))

    // Filter to tour detail pages — URLs on /tours/ path with at least 2 path segments
    const tourUrls = allUrls.filter((url) => {
      try {
        const path = new URL(url).pathname
        return path.startsWith("/tours/") && path.split("/").filter(Boolean).length >= 2
      } catch {
        return false
      }
    })
    console.log(`  Filtered to ${tourUrls.length} tour detail URLs`)

    if (tourUrls.length === 0) {
      console.warn("  WARNING: No tour detail URLs found — check filter logic")
      writeFileSync(
        resolve(outDir, "scraped-vietnamescape-tours.json"),
        JSON.stringify({ tours: [] }, null, 2),
      )
      return
    }

    console.log(`  Batch scraping ${tourUrls.length} tour pages...`)
    const batchResult = await app.batchScrape(tourUrls, {
      options: {
        formats: [
          {
            type: "json" as const,
            // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK types expect Zod v3, incompatible with Zod v4
            schema: TourEnrichExtractSchema as any,
            prompt:
              "Extract tour details for content enrichment. For 'highlights', extract bullet points or feature items. For 'includes', extract included services. For 'excludes', extract what is not included. For 'images', extract all tour image URLs.",
          },
        ],
      },
    })

    const results = batchResult.data ?? []
    console.log(`  Scraped ${results.length} tour pages`)

    // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped document data
    const tours = results.map((item: any) => {
      const extracted = item.json ?? item.extract ?? {}
      const slug = extractSlugFromUrl(item.metadata?.sourceURL ?? item.url ?? "")
      return {
        slug,
        sourceUrl: item.metadata?.sourceURL ?? item.url ?? "",
        name: normalizeContent(extracted.name),
        description: normalizeContent(extracted.description),
        highlights: normalizeStrings(extracted.highlights),
        includes: normalizeStrings(extracted.includes),
        excludes: normalizeStrings(extracted.excludes),
        images: extracted.images ?? [],
      }
    })

    const output = {
      scraped_at: new Date().toISOString(),
      source: "vietnamescapetours.com/tours",
      tours,
    }
    writeFileSync(
      resolve(outDir, "scraped-vietnamescape-tours.json"),
      JSON.stringify(output, null, 2),
    )
    console.log(
      `  Written to scripts/output/scraped-vietnamescape-tours.json (${tours.length} tours)`,
    )
  } catch (err) {
    console.error("  ERROR scraping vietnamescape tours:", err)
  }
}

// --- Source 3: vietnamescapetours.com/cruise/halong-bay-cruises ---

async function scrapeVietnamEscapeCruises() {
  console.log("\n[3/3] Scraping vietnamescapetours.com Ha Long Bay cruises...")

  try {
    console.log("  Discovering cruise URLs via map()...")
    const mapResult = await app.map(
      "https://www.vietnamescapetours.com/cruise/halong-bay-cruises",
      { limit: 200 },
    )

    const allUrls: string[] = (mapResult.links ?? []).map((item) =>
      typeof item === "string" ? item : item.url,
    )
    console.log(`  Discovered ${allUrls.length} URLs total`)
    console.log("  Sample URLs:", allUrls.slice(0, 5))

    // Filter to cruise detail pages — /cruise/ path with at least 2 segments
    const cruiseUrls = allUrls.filter((url) => {
      try {
        const path = new URL(url).pathname
        return path.startsWith("/cruise/") && path.split("/").filter(Boolean).length >= 2
      } catch {
        return false
      }
    })
    console.log(`  Filtered to ${cruiseUrls.length} cruise detail URLs`)

    if (cruiseUrls.length === 0) {
      console.warn("  WARNING: No cruise detail URLs found — check filter logic")
      writeFileSync(
        resolve(outDir, "scraped-vietnamescape-cruises.json"),
        JSON.stringify({ cruises: [] }, null, 2),
      )
      return
    }

    console.log(`  Batch scraping ${cruiseUrls.length} cruise pages...`)
    const batchResult = await app.batchScrape(cruiseUrls, {
      options: {
        formats: [
          {
            type: "json" as const,
            // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK types expect Zod v3, incompatible with Zod v4
            schema: CruiseEnrichExtractSchema as any,
            prompt:
              "Extract cruise details for content enrichment. For 'cabinTypes', extract each cabin category with name, description, images and price. For 'includes', extract what is included. For 'excludes', extract what is not included. For 'images', extract all cruise image URLs.",
          },
        ],
      },
    })

    const results = batchResult.data ?? []
    console.log(`  Scraped ${results.length} cruise pages`)

    // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped document data
    const cruises = results.map((item: any) => {
      const extracted = item.json ?? item.extract ?? {}
      const slug = extractSlugFromUrl(item.metadata?.sourceURL ?? item.url ?? "")
      return {
        slug,
        sourceUrl: item.metadata?.sourceURL ?? item.url ?? "",
        name: normalizeContent(extracted.name),
        description: normalizeContent(extracted.description),
        // biome-ignore lint/suspicious/noExplicitAny: Firecrawl SDK returns untyped data
        cabinTypes: (extracted.cabinTypes ?? []).map((c: any) => ({
          name: normalizeContent(c.name),
          description: normalizeContent(c.description),
          images: c.images ?? [],
          price: c.price,
        })),
        includes: normalizeStrings(extracted.includes),
        excludes: normalizeStrings(extracted.excludes),
        images: extracted.images ?? [],
      }
    })

    const output = {
      scraped_at: new Date().toISOString(),
      source: "vietnamescapetours.com/cruise/halong-bay-cruises",
      cruises,
    }
    writeFileSync(
      resolve(outDir, "scraped-vietnamescape-cruises.json"),
      JSON.stringify(output, null, 2),
    )
    console.log(
      `  Written to scripts/output/scraped-vietnamescape-cruises.json (${cruises.length} cruises)`,
    )
  } catch (err) {
    console.error("  ERROR scraping vietnamescape cruises:", err)
  }
}

// --- CLI entrypoint ---

async function main() {
  const args = process.argv.slice(2)
  const sourceIdx = args.indexOf("--source")
  const source = sourceIdx >= 0 ? args[sourceIdx + 1] : "all"

  const validSources = ["indochina", "vietnamescape-tours", "vietnamescape-cruises", "all"]
  if (!validSources.includes(source)) {
    console.error(`Invalid --source value: "${source}". Valid options: ${validSources.join(", ")}`)
    process.exit(1)
  }

  console.log(`Starting content scrape — source: ${source}`)
  console.log(`Output directory: ${outDir}`)
  const startTime = Date.now()

  if (source === "indochina" || source === "all") {
    await scrapeIndochina()
  }
  if (source === "vietnamescape-tours" || source === "all") {
    await scrapeVietnamEscapeTours()
  }
  if (source === "vietnamescape-cruises" || source === "all") {
    await scrapeVietnamEscapeCruises()
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log(`\nDone in ${duration}s`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
