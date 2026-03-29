/**
 * Targeted re-scrape for includes/excludes/itinerary.
 * The first scrape truncated raw markdown at 5000 chars, cutting off
 * sections that appear lower on the page.
 *
 * This script:
 * 1. Re-fetches each source URL via Jina Reader (full content)
 * 2. Parses ONLY includes, excludes, and itinerary
 * 3. Merges into existing rescrape-results.json
 *
 * Usage:
 *   pnpm exec tsx scripts/rescrape-details.ts
 *   pnpm exec tsx scripts/rescrape-details.ts --skip-fetched
 */
import { readFileSync, writeFileSync } from "fs"
import { resolve } from "path"

const outDir = resolve(__dirname, "output")
const resultsPath = resolve(outDir, "rescrape-results.json")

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

// Load existing results
const existing: RescrapeResult[] = JSON.parse(readFileSync(resultsPath, "utf-8"))
console.log(`Loaded ${existing.length} existing results`)

const skipFetched = process.argv.includes("--skip-fetched")

// Only re-scrape tours missing includes OR itinerary
const needsScrape = existing.filter((r) => {
  if (skipFetched && r.parsed.includes.length > 0 && r.parsed.itinerary.length > 0) return false
  if (!r.sourceUrl) return false
  return r.parsed.includes.length === 0 || r.parsed.itinerary.length === 0
})

console.log(`Need re-scrape: ${needsScrape.length} (missing includes or itinerary)\n`)

async function fetchViaJina(url: string): Promise<string | null> {
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: { Accept: "text/markdown" },
      signal: AbortSignal.timeout(30000),
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

// ── Parsing (focused on includes/excludes/itinerary) ───────────────────

function parseIncludes(md: string): string[] {
  const items: string[] = []

  const includePatterns = [
    /(?:^|\n)#{1,4}\s*(?:what'?s?\s+)?(?:included|price\s+includes?|tour\s+includes?|package\s+includes?)[^\n]*\n([\s\S]*?)(?=\n#{1,4}\s|\n(?:what'?s?\s+)?(?:not|exclud)|$)/gi,
    /(?:^|\n)\*\*(?:what'?s?\s+)?(?:included|price\s+includes?|tour\s+includes?)\*\*[^\n]*\n([\s\S]*?)(?=\n\*\*(?:not|exclud)|\n#{1,4}\s|$)/gi,
    /(?:^|\n)(?:included|price\s+includes?|the\s+price\s+includes?)[:\s]*\n([\s\S]*?)(?=\n(?:not\s+included|exclud|#{1,4}\s)|$)/gi,
  ]

  for (const pattern of includePatterns) {
    let match
    while ((match = pattern.exec(md)) !== null) {
      const extracted = extractListItems(match[1])
      if (extracted.length > items.length) {
        items.length = 0
        items.push(...extracted)
      }
    }
  }

  return items
}

function parseExcludes(md: string): string[] {
  const items: string[] = []

  const excludePatterns = [
    /(?:^|\n)#{1,4}\s*(?:what'?s?\s+)?(?:not\s+included|excluded|excludes?|price\s+excludes?)[^\n]*\n([\s\S]*?)(?=\n#{1,4}\s|\n\*\*|$)/gi,
    /(?:^|\n)\*\*(?:what'?s?\s+)?(?:not\s+included|excluded|excludes?)\*\*[^\n]*\n([\s\S]*?)(?=\n\*\*|\n#{1,4}\s|$)/gi,
    /(?:^|\n)(?:not\s+included|excluded|the\s+price\s+(?:does\s+not|doesn'?t)\s+include)[:\s]*\n([\s\S]*?)(?=\n#{1,4}\s|\n\*\*|$)/gi,
  ]

  for (const pattern of excludePatterns) {
    let match
    while ((match = pattern.exec(md)) !== null) {
      const extracted = extractListItems(match[1])
      if (extracted.length > items.length) {
        items.length = 0
        items.push(...extracted)
      }
    }
  }

  return items
}

function parseItinerary(md: string): { day: string; title: string; description: string }[] {
  interface DayMatch {
    index: number
    day: string
    title: string
  }

  const allMatches: DayMatch[] = []

  const dayPatterns = [
    /(?:^|\n)#{1,4}\s*Day\s*(\d+)\s*[:\-–—.]\s*(.+?)(?:\n|$)/gi,
    /(?:^|\n)\*\*Day\s*(\d+)\s*[:\-–—.]\s*\*\*\s*(.+?)(?:\n|$)/gi,
    /(?:^|\n)Day\s*(\d+)\s*[:\-–—]\s*(.+?)(?:\n|$)/gi,
    /(?:^|\n)DAY\s*(\d+)\s*[:\-–—.]\s*(.+?)(?:\n|$)/gi,
  ]

  for (const pattern of dayPatterns) {
    let match
    while ((match = pattern.exec(md)) !== null) {
      const dayNum = match[1]
      const isDuplicate = allMatches.find((m) => Math.abs(m.index - match!.index) < 5)
      if (!isDuplicate) {
        allMatches.push({
          index: match.index,
          day: `Day ${dayNum}`,
          title: match[2].replace(/\*+/g, "").trim(),
        })
      }
    }
  }

  allMatches.sort((a, b) => a.index - b.index)

  const days: { day: string; title: string; description: string }[] = []
  for (let i = 0; i < allMatches.length; i++) {
    const start = allMatches[i].index
    const end = i + 1 < allMatches.length ? allMatches[i + 1].index : start + 1000
    const chunk = md.slice(start, end)
    const desc = chunk
      .split("\n")
      .slice(1)
      .filter((l) => !l.match(/^#{1,4}\s/) && !l.match(/^\*\*Day\s/i))
      .map((l) => l.replace(/^\s*[-*]\s*/, "").trim())
      .filter((l) => l.length > 0)
      .join(" ")
      .slice(0, 500)

    days.push({
      day: allMatches[i].day,
      title: allMatches[i].title,
      description: desc,
    })
  }

  return days
}

function extractListItems(text: string): string[] {
  const items: string[] = []
  for (const line of text.split("\n")) {
    const cleaned = line
      .replace(/^[-*•✓✔✅⭐★☆►▶▸→➤✘✗❌]\s*/, "")
      .replace(/^\d+[.)]\s*/, "")
      .replace(/^\s*[-*]\s*/, "")
      .trim()
    if (cleaned.length > 3 && cleaned.length < 500 && !cleaned.startsWith("#") && !cleaned.startsWith("![")) {
      items.push(cleaned)
    }
  }
  return items
}

// ── Main ───────────────────────────────────────────────────────────────

async function main() {
  const resultMap = new Map(existing.map((r) => [r.slug, r]))
  let updated = 0
  let failed = 0

  for (let i = 0; i < needsScrape.length; i++) {
    const entry = needsScrape[i]
    const pct = `[${i + 1}/${needsScrape.length}]`

    const md = await fetchViaJina(entry.sourceUrl)

    if (!md) {
      console.log(`${pct} ${entry.slug} — failed`)
      failed++
      await sleep(1000)
      continue
    }

    const includes = parseIncludes(md)
    const excludes = parseExcludes(md)
    const itinerary = parseItinerary(md)

    const current = resultMap.get(entry.slug)!
    let changed = false

    if (includes.length > current.parsed.includes.length) {
      current.parsed.includes = includes
      changed = true
    }
    if (excludes.length > current.parsed.excludes.length) {
      current.parsed.excludes = excludes
      changed = true
    }
    if (itinerary.length > current.parsed.itinerary.length) {
      current.parsed.itinerary = itinerary
      changed = true
    }

    const parts = [
      includes.length ? `${includes.length} inc` : "",
      excludes.length ? `${excludes.length} exc` : "",
      itinerary.length ? `${itinerary.length} days` : "",
    ].filter(Boolean)

    if (changed) {
      console.log(`${pct} ${entry.slug} — ${parts.join(", ")}`)
      updated++
    } else {
      console.log(`${pct} ${entry.slug} — no improvement`)
    }

    // Save every 20
    if ((i + 1) % 20 === 0) {
      writeFileSync(resultsPath, JSON.stringify([...resultMap.values()], null, 2))
      // Longer pause between batches
      await sleep(3000 + Math.random() * 2000)
    } else {
      // Random delay between requests: 800-2500ms
      await sleep(800 + Math.random() * 1700)
    }
  }

  // Final save
  writeFileSync(resultsPath, JSON.stringify([...resultMap.values()], null, 2))

  const final = [...resultMap.values()]
  const withInc = final.filter((r) => r.parsed.includes.length > 0).length
  const withExc = final.filter((r) => r.parsed.excludes.length > 0).length
  const withItin = final.filter((r) => r.parsed.itinerary.length > 0).length

  console.log(`\n── Final totals (${final.length} tours) ──`)
  console.log(`  Includes: ${withInc} (was 86)`)
  console.log(`  Excludes: ${withExc}`)
  console.log(`  Itinerary: ${withItin} (was 29)`)
  console.log(`  Updated: ${updated}, Failed: ${failed}`)
}

main().catch(console.error)
