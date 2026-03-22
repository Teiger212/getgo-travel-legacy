/**
 * Step 3: Web search ambiguous tours via Firecrawl
 * Only searches tours classified as "needs-research" or "obvious-mismatch" (to verify).
 * Skips multi-region and non-vietnam tours.
 *
 * Reads:  plans/tour-region-audit/crosscheck.json
 * Writes: plans/tour-region-audit/research/{slug}.json (per tour)
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import FirecrawlApp from "@mendable/firecrawl-js"
import { readFileSync, writeFileSync, mkdirSync } from "fs"
import { resolve } from "path"

const apiKey = process.env.FIRECRAWL_API_KEY
if (!apiKey) {
  console.error("Missing FIRECRAWL_API_KEY in .env.local")
  process.exit(1)
}

const firecrawl = new FirecrawlApp({ apiKey })

interface CrosscheckEntry {
  _id: string
  name: string
  slug: string
  currentRegion: string | null
  classification: string
  matchedRegions: string[]
  suggestedRegion: string | null
  reason: string
}

interface ResearchResult {
  _id: string
  name: string
  slug: string
  currentRegion: string | null
  classification: string
  crosscheckSuggestion: string | null
  searchQuery: string
  searchResults: Array<{ title: string; url: string; description: string }>
  error?: string
}

async function searchTour(entry: CrosscheckEntry): Promise<ResearchResult> {
  const query = `"${entry.name}" Vietnam tour`
  console.log(`  Searching: ${query}`)

  try {
    const response = await firecrawl.search(query, { limit: 5 })
    const results = (response as any)?.data || (response as any)?.web || []

    const searchResults = Array.isArray(results)
      ? results.map((r: any) => ({
          title: r.title || "",
          url: r.url || r.link || "",
          description: r.description || r.snippet || "",
        }))
      : []

    return {
      _id: entry._id,
      name: entry.name,
      slug: entry.slug,
      currentRegion: entry.currentRegion,
      classification: entry.classification,
      crosscheckSuggestion: entry.suggestedRegion,
      searchQuery: query,
      searchResults,
    }
  } catch (err: any) {
    console.error(`  Error searching "${entry.name}": ${err.message}`)
    return {
      _id: entry._id,
      name: entry.name,
      slug: entry.slug,
      currentRegion: entry.currentRegion,
      classification: entry.classification,
      crosscheckSuggestion: entry.suggestedRegion,
      searchQuery: query,
      searchResults: [],
      error: err.message,
    }
  }
}

// Simple promise pool: run fn on items with max concurrency
async function pool<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = []
  let index = 0

  async function worker() {
    while (index < items.length) {
      const i = index++
      results[i] = await fn(items[i])
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()))
  return results
}

async function main() {
  const crosscheckPath = resolve(__dirname, "../plans/tour-region-audit/crosscheck.json")
  const entries: CrosscheckEntry[] = JSON.parse(readFileSync(crosscheckPath, "utf-8"))

  // Filter to tours that need web research
  const toResearch = entries.filter(
    (e) => e.classification === "needs-research" || e.classification === "obvious-mismatch"
  )

  console.log(`${entries.length} total tours, ${toResearch.length} need web research\n`)

  if (toResearch.length === 0) {
    console.log("No tours need research. Done.")
    return
  }

  const researchDir = resolve(__dirname, "../plans/tour-region-audit/research")
  mkdirSync(researchDir, { recursive: true })

  const results = await pool(toResearch, 5, searchTour)

  // Write individual files
  for (const result of results) {
    const outPath = resolve(researchDir, `${result.slug}.json`)
    writeFileSync(outPath, JSON.stringify(result, null, 2))
  }

  // Summary
  const withResults = results.filter((r) => r.searchResults.length > 0)
  const withErrors = results.filter((r) => r.error)
  console.log(`\nDone. ${withResults.length}/${results.length} tours got search results.`)
  if (withErrors.length > 0) {
    console.log(`${withErrors.length} had errors:`)
    for (const e of withErrors) console.log(`  "${e.name}": ${e.error}`)
  }
  console.log(`Research files written to ${researchDir}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
