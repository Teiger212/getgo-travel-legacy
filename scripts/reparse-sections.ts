/**
 * Re-parse existing scraped markdown using section-based extraction.
 * No re-fetching — just smarter parsing of what we already have.
 *
 * Strategy: Find section headings, grab everything between them.
 * No regex matching on individual items — just capture raw blocks.
 *
 * Usage:
 *   pnpm exec tsx scripts/reparse-sections.ts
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

const results: RescrapeResult[] = JSON.parse(readFileSync(resultsPath, "utf-8"))
console.log(`Loaded ${results.length} results\n`)

// ── Section-based extraction ───────────────────────────────────────────

function splitIntoSections(md: string): { heading: string; level: number; body: string }[] {
  const headingRe = /(?:^|\n)(#{1,4})\s+(.+?)(?:\n|$)|(?:^|\n)\*\*(.+?)\*\*\s*(?:\n|$)/g
  let match: RegExpExecArray | null = null
  const headings: { idx: number; heading: string; level: number }[] = []

  while ((match = headingRe.exec(md)) !== null) {
    const heading = (match[2] || match[3] || "").trim()
    const level = match[1] ? match[1].length : 3
    if (heading.length > 2 && heading.length < 200) {
      headings.push({ idx: match.index, heading, level })
    }
  }

  const sections: { heading: string; level: number; body: string }[] = []
  for (let i = 0; i < headings.length; i++) {
    const start = headings[i].idx
    const end = i + 1 < headings.length ? headings[i + 1].idx : md.length
    const bodyStart = md.indexOf("\n", start) + 1
    const body = md.slice(bodyStart, end).trim()
    sections.push({ heading: headings[i].heading, level: headings[i].level, body })
  }

  return sections
}

function headingMatches(heading: string, patterns: string[]): boolean {
  const h = heading.toLowerCase().replace(/[^a-z0-9\s]/g, "")
  return patterns.some((p) => h.includes(p))
}

const ITINERARY_PATTERNS = [
  "itinerary", "detailed itinerary", "full itinerary", "tour itinerary",
  "day by day", "schedule", "program", "tour program",
]

const INCLUDES_PATTERNS = [
  "inclusion", "included", "includes", "price includes",
  "tour includes", "package includes", "whats included",
]

const EXCLUDES_PATTERNS = [
  "exclusion", "excluded", "excludes", "not included",
  "price excludes", "price does not include", "whats not included",
]

function extractItems(body: string): string[] {
  const items: string[] = []
  for (const line of body.split("\n")) {
    const cleaned = line
      .replace(/^[-*\u2022\u2713\u2714\u2705\u2B50\u2605\u2606\u25BA\u25B6\u25B8\u2192\u27A4\u2718\u2717\u274C]\s*/, "")
      .replace(/^\d+[.)]\s*/, "")
      .replace(/^\s*[-*]\s*/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\*\*/g, "")
      .trim()
    if (cleaned.length > 3 && cleaned.length < 500 && !cleaned.startsWith("#") && !cleaned.startsWith("![") && !cleaned.startsWith("http")) {
      items.push(cleaned)
    }
  }
  return items
}

function extractItinerary(
  body: string,
  subsections: { heading: string; body: string }[],
): { day: string; title: string; description: string }[] {
  const entries: { day: string; title: string; description: string }[] = []

  // Strategy 1: Use subsections (h3s under the itinerary h2)
  if (subsections.length > 0) {
    for (const sub of subsections) {
      const heading = sub.heading.trim()

      const dayMatch = heading.match(/^(Day\s*\d+)/i)
      const timeRangeMatch = heading.match(/^(\d{1,2}[:.]\d{2}\s*[--]\s*\d{1,2}[:.]\d{2})\s*[:\-\u2013]+\s*(.*)/i)
      const timeMatch = heading.match(/^(\d{1,2}[:.]\d{2})\s*[:\-\u2013]+\s*(.*)/i)

      let label: string
      let title: string

      if (dayMatch) {
        label = dayMatch[1]
        title = heading.slice(dayMatch[0].length).replace(/^[\s:\-\u2013]+/, "").trim()
      } else if (timeRangeMatch) {
        label = timeRangeMatch[1]
        title = timeRangeMatch[2].trim()
      } else if (timeMatch) {
        label = timeMatch[1]
        title = timeMatch[2].trim()
      } else {
        label = `Stop ${entries.length + 1}`
        title = heading
      }

      const desc = sub.body
        .split("\n")
        .filter((l) => !l.startsWith("#") && !l.startsWith("!["))
        .map((l) => l.replace(/\*\*/g, "").trim())
        .filter((l) => l.length > 0)
        .join(" ")
        .slice(0, 500)

      if (title || desc) {
        entries.push({ day: label, title, description: desc })
      }
    }
  }

  // Strategy 2: Inline patterns in body text
  if (entries.length === 0) {
    const dayRe = /(?:^|\n)(?:#{1,4}\s*)?\**(?:Day\s*(\d+)|(\d{1,2}[:.]\d{2}(?:\s*[-\u2013]\s*\d{1,2}[:.]\d{2})?))\**\s*[:\-\u2013.]\s*\**(.+?)\**(?:\n|$)/gi
    let m: RegExpExecArray | null = null
    const matches: { idx: number; label: string; title: string }[] = []

    while ((m = dayRe.exec(body)) !== null) {
      const label = m[1] ? `Day ${m[1]}` : m[2] || `Entry ${matches.length + 1}`
      matches.push({ idx: m.index, label, title: m[3].replace(/\*+/g, "").trim() })
    }

    for (let i = 0; i < matches.length; i++) {
      const start = body.indexOf("\n", matches[i].idx) + 1
      const end = i + 1 < matches.length ? matches[i + 1].idx : start + 500
      const desc = body.slice(start, end)
        .split("\n")
        .filter((l) => !l.match(/^#{1,4}\s/) && l.trim().length > 0)
        .map((l) => l.replace(/\*+/g, "").trim())
        .join(" ")
        .slice(0, 500)
      entries.push({ day: matches[i].label, title: matches[i].title, description: desc })
    }
  }

  return entries
}

// ── Main ───────────────────────────────────────────────────────────────

let improvedItinerary = 0
let improvedIncludes = 0
let improvedExcludes = 0

for (const result of results) {
  if (!result.rawMarkdown || result.rawMarkdown.length < 100) continue

  const sections = splitIntoSections(result.rawMarkdown)

  for (let i = 0; i < sections.length; i++) {
    const s = sections[i]

    if (headingMatches(s.heading, ITINERARY_PATTERNS)) {
      const subs: { heading: string; body: string }[] = []
      for (let j = i + 1; j < sections.length; j++) {
        if (sections[j].level <= s.level) break
        subs.push({ heading: sections[j].heading, body: sections[j].body })
      }
      const itinerary = extractItinerary(s.body, subs)
      if (itinerary.length > result.parsed.itinerary.length) {
        result.parsed.itinerary = itinerary
        improvedItinerary++
      }
    }

    if (headingMatches(s.heading, INCLUDES_PATTERNS)) {
      const items = extractItems(s.body)
      if (items.length > result.parsed.includes.length) {
        result.parsed.includes = items
        improvedIncludes++
      }
    }

    if (headingMatches(s.heading, EXCLUDES_PATTERNS)) {
      const items = extractItems(s.body)
      if (items.length > result.parsed.excludes.length) {
        result.parsed.excludes = items
        improvedExcludes++
      }
    }
  }
}

writeFileSync(resultsPath, JSON.stringify(results, null, 2))

const withInc = results.filter((r) => r.parsed.includes.length > 0).length
const withExc = results.filter((r) => r.parsed.excludes.length > 0).length
const withItin = results.filter((r) => r.parsed.itinerary.length > 0).length

console.log("-- Re-parse results --")
console.log(`  Itinerary improved: ${improvedItinerary} tours`)
console.log(`  Includes improved: ${improvedIncludes} tours`)
console.log(`  Excludes improved: ${improvedExcludes} tours`)
console.log()
console.log(`-- Final totals (${results.length} tours) --`)
console.log(`  Includes: ${withInc}`)
console.log(`  Excludes: ${withExc}`)
console.log(`  Itinerary: ${withItin}`)
