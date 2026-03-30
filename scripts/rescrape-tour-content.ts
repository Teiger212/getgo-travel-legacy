/**
 * Re-scrape tour source URLs via Jina Reader to extract missing content.
 * Focuses on tours matched to Sanity entries first.
 *
 * Reads:  scripts/output/scraped-tours-full.json (source URLs)
 *         scripts/output/smart-match-summary.csv  (match data)
 * Writes: scripts/output/rescrape-results.json    (full results)
 *         scripts/output/rescrape-summary.csv     (human-readable)
 */
import { existsSync, readFileSync, writeFileSync } from "fs"
import { resolve } from "path"

const outDir = resolve(__dirname, "output")

// ── Load source URLs ───────────────────────────────────────────────────

interface ScrapedTour {
  source: string
  slug: string
  sourceUrl: string
  name: string
}

const scrapedData = JSON.parse(readFileSync(resolve(outDir, "scraped-tours-full.json"), "utf-8"))
const allScraped: ScrapedTour[] = scrapedData.tours || scrapedData

// ── Load match data to prioritize ──────────────────────────────────────

const matchCsv = readFileSync(resolve(outDir, "smart-match-summary.csv"), "utf-8")
const matchLines = matchCsv.split("\n").slice(1).filter(Boolean)

interface MatchInfo {
  slug: string
  action: string
  confidence: number
  sanityMatch: string
  sourceUrl: string
}

const matches: MatchInfo[] = matchLines.map((line) => {
  const cols = line.split(",")
  return {
    slug: cols[1],
    action: cols[3],
    confidence: parseFloat(cols[4]) || 0,
    sanityMatch: cols[5],
    sourceUrl: cols[10],
  }
})

// Sort: likely-match first, then possible-match, then new-tour
const priority: Record<string, number> = { "likely-match": 0, "possible-match": 1, "new-tour": 2 }
const sorted = [...allScraped].sort((a, b) => {
  const ma = matches.find((m) => m.slug === a.slug)
  const mb = matches.find((m) => m.slug === b.slug)
  const pa = priority[ma?.action ?? "new-tour"] ?? 3
  const pb = priority[mb?.action ?? "new-tour"] ?? 3
  return pa - pb
})

// ── Jina Reader fetch ──────────────────────────────────────────────────

async function fetchViaJina(url: string): Promise<string | null> {
  try {
    const jinaUrl = `https://r.jina.ai/${url}`
    const res = await fetch(jinaUrl, {
      headers: { Accept: "text/markdown" },
      signal: AbortSignal.timeout(30000),
    })
    if (!res.ok) {
      console.error(`  HTTP ${res.status} for ${url}`)
      return null
    }
    return await res.text()
  } catch (err: any) {
    console.error(`  Error fetching ${url}: ${err.message}`)
    return null
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

// ── Content parsing ────────────────────────────────────────────────────

interface ParsedContent {
  description: string
  highlights: string[]
  includes: string[]
  excludes: string[]
  itinerary: { day: string; title: string; description: string }[]
  price: string | null
  duration: string | null
  images: string[]
}

function parseMarkdown(md: string): ParsedContent {
  const result: ParsedContent = {
    description: "",
    highlights: [],
    includes: [],
    excludes: [],
    itinerary: [],
    price: null,
    duration: null,
    images: [],
  }

  // Extract images
  const imgRe = /!\[.*?\]\((https?:\/\/[^\s)]+)\)/g
  let imgMatch
  while ((imgMatch = imgRe.exec(md)) !== null) {
    result.images.push(imgMatch[1])
  }

  // Sections — split by headings
  const sections = md.split(/^#{1,3}\s+/m).map((s) => s.trim())

  for (const section of sections) {
    const firstLine = section.split("\n")[0].toLowerCase()
    const body = section.split("\n").slice(1).join("\n").trim()

    // Description — first substantial paragraph
    if (!result.description && section.length > 100 && !firstLine.match(/highlight|include|exclude|itinerary|day\s+\d/)) {
      // Take first paragraph
      const paras = section.split(/\n\n+/)
      const desc = paras.find((p) => p.length > 50 && !p.startsWith("!") && !p.startsWith("-") && !p.startsWith("#"))
      if (desc) result.description = desc.replace(/\n/g, " ").trim().slice(0, 500)
    }

    if (firstLine.match(/highlight|key feature|what.*special/i)) {
      result.highlights = extractList(body)
    } else if (firstLine.match(/include|what.*included|included in/i) && !firstLine.match(/not|exclud/i)) {
      result.includes = extractList(body)
    } else if (firstLine.match(/exclud|not.*includ|what.*not/i)) {
      result.excludes = extractList(body)
    } else if (firstLine.match(/itinerary|day\s*by\s*day|schedule|program/i)) {
      result.itinerary = extractItinerary(body)
    }
  }

  // Fallback: try to extract itinerary from "Day X:" patterns anywhere
  if (result.itinerary.length === 0) {
    result.itinerary = extractItinerary(md)
  }

  // Fallback: try to extract highlights from bullet lists near top
  if (result.highlights.length === 0) {
    const bulletSection = md.match(/(?:^|\n)((?:[-*✓✔]\s+.+\n?){3,})/m)
    if (bulletSection) {
      result.highlights = extractList(bulletSection[1])
    }
  }

  // Price
  const priceMatch = md.match(/(?:from|price|cost|rate)[:\s]*\$?\s*(\d[\d,]+)/i) || md.match(/\$\s*(\d[\d,]+)/i)
  if (priceMatch) result.price = priceMatch[1].replace(",", "")

  // Duration
  const durMatch = md.match(/(\d+)\s*(?:days?|nights?)/i)
  if (durMatch) result.duration = durMatch[0]

  return result
}

function extractList(text: string): string[] {
  const items: string[] = []
  const lines = text.split("\n")
  for (const line of lines) {
    const cleaned = line.replace(/^[-*•✓✔✅⭐★☆►▶▸→➤]\s*/, "").replace(/^\d+[.)]\s*/, "").trim()
    if (cleaned.length > 5 && cleaned.length < 300) {
      items.push(cleaned)
    }
  }
  return items
}

function extractItinerary(text: string): { day: string; title: string; description: string }[] {
  const days: { day: string; title: string; description: string }[] = []
  // Match "Day 1:", "Day 1 -", "Day 1.", "**Day 1:**" etc.
  const dayRe = /(?:^|\n)\**\s*Day\s*(\d+)\s*[:\-–—.]\s*\**\s*(.+?)(?:\n|$)/gi
  let match
  const matches: { index: number; day: string; title: string }[] = []

  while ((match = dayRe.exec(text)) !== null) {
    matches.push({ index: match.index, day: `Day ${match[1]}`, title: match[2].replace(/\*+/g, "").trim() })
  }

  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index
    const end = i + 1 < matches.length ? matches[i + 1].index : start + 500
    const chunk = text.slice(start, end).split("\n").slice(1).join(" ").trim()
    days.push({
      day: matches[i].day,
      title: matches[i].title,
      description: chunk.slice(0, 300),
    })
  }

  return days
}

// ── Main ───────────────────────────────────────────────────────────────

interface RescrapeResult {
  slug: string
  source: string
  sourceUrl: string
  matchAction: string
  sanityMatch: string
  parsed: ParsedContent
  rawMarkdown: string
  fetchedAt: string
}

async function main() {
  // Check for existing partial results to resume
  const resultsPath = resolve(outDir, "rescrape-results.json")
  let existing: RescrapeResult[] = []
  if (existsSync(resultsPath)) {
    existing = JSON.parse(readFileSync(resultsPath, "utf-8"))
    console.log(`Resuming — ${existing.length} already fetched`)
  }
  const doneSet = new Set(existing.map((r) => r.slug))

  const results: RescrapeResult[] = [...existing]
  const todo = sorted.filter((t) => !doneSet.has(t.slug))

  console.log(`Fetching ${todo.length} tours via Jina Reader...\n`)

  for (let i = 0; i < todo.length; i++) {
    const tour = todo[i]
    const matchInfo = matches.find((m) => m.slug === tour.slug)

    console.log(`[${i + 1}/${todo.length}] ${tour.slug} (${matchInfo?.action || "unknown"})`)

    const md = await fetchViaJina(tour.sourceUrl)

    if (md) {
      const parsed = parseMarkdown(md)
      const fields = [
        parsed.description ? "desc" : "",
        parsed.highlights.length ? `${parsed.highlights.length} highlights` : "",
        parsed.includes.length ? `${parsed.includes.length} includes` : "",
        parsed.excludes.length ? `${parsed.excludes.length} excludes` : "",
        parsed.itinerary.length ? `${parsed.itinerary.length} days` : "",
        parsed.price ? `$${parsed.price}` : "",
        parsed.images.length ? `${parsed.images.length} imgs` : "",
      ].filter(Boolean)
      console.log(`  ✓ ${fields.join(", ") || "no structured data found"}`)

      results.push({
        slug: tour.slug,
        source: tour.source,
        sourceUrl: tour.sourceUrl,
        matchAction: matchInfo?.action || "unknown",
        sanityMatch: matchInfo?.sanityMatch || "",
        parsed,
        rawMarkdown: md.slice(0, 5000), // cap raw to save space
        fetchedAt: new Date().toISOString(),
      })
    } else {
      console.log("  ✗ failed")
      results.push({
        slug: tour.slug,
        source: tour.source,
        sourceUrl: tour.sourceUrl,
        matchAction: matchInfo?.action || "unknown",
        sanityMatch: matchInfo?.sanityMatch || "",
        parsed: { description: "", highlights: [], includes: [], excludes: [], itinerary: [], price: null, duration: null, images: [] },
        rawMarkdown: "",
        fetchedAt: new Date().toISOString(),
      })
    }

    // Save progress every 10 tours
    if (results.length % 10 === 0) {
      writeFileSync(resultsPath, JSON.stringify(results, null, 2))
    }

    // Rate limit: 1 req/sec
    await sleep(1000)
  }

  // Final save
  writeFileSync(resultsPath, JSON.stringify(results, null, 2))

  // Summary CSV
  const csvLines = ["Slug,Source,Match,Description,Highlights,Includes,Excludes,Itinerary Days,Price,Images,Source URL"]
  for (const r of results) {
    const p = r.parsed
    csvLines.push([
      r.slug,
      r.source,
      r.matchAction,
      p.description ? "yes" : "no",
      p.highlights.length,
      p.includes.length,
      p.excludes.length,
      p.itinerary.length,
      p.price || "",
      p.images.length,
      r.sourceUrl,
    ].join(","))
  }
  writeFileSync(resolve(outDir, "rescrape-summary.csv"), csvLines.join("\n"))

  // Stats
  const withDesc = results.filter((r) => r.parsed.description).length
  const withHighlights = results.filter((r) => r.parsed.highlights.length > 0).length
  const withIncludes = results.filter((r) => r.parsed.includes.length > 0).length
  const withItinerary = results.filter((r) => r.parsed.itinerary.length > 0).length
  const withPrice = results.filter((r) => r.parsed.price).length
  const withImages = results.filter((r) => r.parsed.images.length > 0).length

  console.log(`\n── Summary (${results.length} tours) ──`)
  console.log(`  Description: ${withDesc}`)
  console.log(`  Highlights: ${withHighlights}`)
  console.log(`  Includes: ${withIncludes}`)
  console.log(`  Itinerary: ${withItinerary}`)
  console.log(`  Price: ${withPrice}`)
  console.log(`  Images: ${withImages}`)
  console.log(`\nSaved to ${resultsPath}`)
}

main().catch(console.error)
