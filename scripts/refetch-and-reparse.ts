/**
 * Re-fetch truncated tours with full markdown, then re-parse with section-based extraction.
 * Only targets tours where rawMarkdown was capped at 5000 chars AND missing includes or itinerary.
 *
 * Usage: pnpm exec tsx scripts/refetch-and-reparse.ts
 */
import { readFileSync, writeFileSync } from "fs"
import { resolve } from "path"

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

const needsFetch = results.filter(
  (r) => r.rawMarkdown.length >= 4990 && r.sourceUrl &&
    (r.parsed.itinerary.length === 0 || r.parsed.includes.length === 0),
)
console.log(`Loaded ${results.length} | Need re-fetch: ${needsFetch.length}\n`)

async function fetchJina(url: string): Promise<string | null> {
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: { Accept: "text/markdown" }, signal: AbortSignal.timeout(30000),
    })
    return res.ok ? await res.text() : null
  } catch { return null }
}
function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)) }

// -- Section parser --

function splitSections(md: string) {
  const re = /(?:^|\n)(#{1,4})\s+(.+?)(?:\n|$)|(?:^|\n)\*\*(.+?)\*\*\s*(?:\n|$)/g
  let m: RegExpExecArray | null
  const hs: { idx: number; h: string; lvl: number }[] = []
  while ((m = re.exec(md))) {
    const h = (m[2] || m[3] || "").trim()
    if (h.length > 2 && h.length < 200) hs.push({ idx: m.index, h, lvl: m[1] ? m[1].length : 3 })
  }
  return hs.map((h, i) => {
    const bodyStart = md.indexOf("\n", h.idx) + 1
    const end = i + 1 < hs.length ? hs[i + 1].idx : md.length
    return { heading: h.h, level: h.lvl, body: md.slice(bodyStart, end).trim() }
  })
}

function hMatch(heading: string, pats: string[]) {
  const h = heading.toLowerCase().replace(/[^a-z0-9\s]/g, "")
  return pats.some((p) => h.includes(p))
}

const ITIN = ["itinerary", "detailed itinerary", "full itinerary", "tour itinerary", "day by day", "schedule", "program"]
const INC = ["inclusion", "included", "includes", "price includes", "tour includes", "package includes", "whats included"]
const EXC = ["exclusion", "excluded", "excludes", "not included", "price excludes", "whats not included"]

function extractItems(body: string): string[] {
  return body.split("\n").map((l) =>
    l.replace(/^[-*\u2022\u2713\u2714\u2705\u2B50\u25BA\u25B6\u2192\u27A4\u2718\u274C]\s*/, "")
      .replace(/^\d+[.)]\s*/, "").replace(/^\s*[-*]\s*/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "").trim()
  ).filter((c) => c.length > 3 && c.length < 500 && !c.startsWith("#") && !c.startsWith("![") && !c.startsWith("http"))
}

function extractItin(body: string, subs: { heading: string; body: string }[]): ItinEntry[] {
  const entries: ItinEntry[] = []
  if (subs.length > 0) {
    for (const sub of subs) {
      const h = sub.heading.trim()
      const dm = h.match(/^(Day\s*\d+)/i)
      const tr = h.match(/^(\d{1,2}[:.]\d{2}\s*[-\u2013]\s*\d{1,2}[:.]\d{2})\s*[:\-\u2013]+\s*(.*)/i)
      const tm = h.match(/^(\d{1,2}[:.]\d{2})\s*[:\-\u2013]+\s*(.*)/i)
      let label: string, title: string
      if (dm) { label = dm[1]; title = h.slice(dm[0].length).replace(/^[\s:\-\u2013]+/, "").trim() }
      else if (tr) { label = tr[1]; title = tr[2].trim() }
      else if (tm) { label = tm[1]; title = tm[2].trim() }
      else { label = `Stop ${entries.length + 1}`; title = h }
      const desc = sub.body.split("\n").filter((l) => !l.startsWith("#") && !l.startsWith("!["))
        .map((l) => l.replace(/\*\*/g, "").trim()).filter((l) => l.length > 0).join(" ").slice(0, 500)
      if (title || desc) entries.push({ day: label, title, description: desc })
    }
  }
  if (entries.length === 0) {
    const re = /(?:^|\n)(?:#{1,4}\s*)?\**(?:Day\s*(\d+)|(\d{1,2}[:.]\d{2}(?:\s*[-\u2013]\s*\d{1,2}[:.]\d{2})?))\**\s*[:\-\u2013.]\s*\**(.+?)\**(?:\n|$)/gi
    let m: RegExpExecArray | null
    const ms: { idx: number; label: string; title: string }[] = []
    while ((m = re.exec(body))) ms.push({ idx: m.index, label: m[1] ? `Day ${m[1]}` : m[2] || `Entry ${ms.length + 1}`, title: m[3].replace(/\*+/g, "").trim() })
    for (let i = 0; i < ms.length; i++) {
      const s = body.indexOf("\n", ms[i].idx) + 1
      const e = i + 1 < ms.length ? ms[i + 1].idx : s + 500
      const d = body.slice(s, e).split("\n").filter((l) => !l.match(/^#{1,4}\s/) && l.trim().length > 0).map((l) => l.replace(/\*+/g, "").trim()).join(" ").slice(0, 500)
      entries.push({ day: ms[i].label, title: ms[i].title, description: d })
    }
  }
  return entries
}

function parseMd(md: string) {
  const secs = splitSections(md)
  let inc: string[] = [], exc: string[] = [], itin: ItinEntry[] = []
  for (let i = 0; i < secs.length; i++) {
    const s = secs[i]
    if (hMatch(s.heading, ITIN)) {
      const subs: { heading: string; body: string }[] = []
      for (let j = i + 1; j < secs.length; j++) {
        if (secs[j].level <= s.level) break
        subs.push({ heading: secs[j].heading, body: secs[j].body })
      }
      const p = extractItin(s.body, subs)
      if (p.length > itin.length) itin = p
    }
    if (hMatch(s.heading, INC)) { const it = extractItems(s.body); if (it.length > inc.length) inc = it }
    if (hMatch(s.heading, EXC)) { const it = extractItems(s.body); if (it.length > exc.length) exc = it }
  }
  return { includes: inc, excludes: exc, itinerary: itin }
}

// -- Main --

async function main() {
  let updated = 0, failed = 0
  for (let i = 0; i < needsFetch.length; i++) {
    const entry = needsFetch[i]
    const md = await fetchJina(entry.sourceUrl)
    if (!md || md.length < 200) { console.log(`[${i + 1}/${needsFetch.length}] ${entry.slug} - failed`); failed++; }
    else {
      const cur = resultMap.get(entry.slug)!
      cur.rawMarkdown = md.slice(0, 50000)
      const p = parseMd(md)
      let changed = false
      if (p.includes.length > cur.parsed.includes.length) { cur.parsed.includes = p.includes; changed = true }
      if (p.excludes.length > cur.parsed.excludes.length) { cur.parsed.excludes = p.excludes; changed = true }
      if (p.itinerary.length > cur.parsed.itinerary.length) { cur.parsed.itinerary = p.itinerary; changed = true }
      const parts = [p.includes.length ? `${p.includes.length} inc` : "", p.excludes.length ? `${p.excludes.length} exc` : "", p.itinerary.length ? `${p.itinerary.length} itin` : ""].filter(Boolean)
      console.log(`[${i + 1}/${needsFetch.length}] ${entry.slug} - ${changed ? parts.join(", ") || "parsed but empty" : "no new data"}`)
      if (changed) updated++
    }
    if ((i + 1) % 20 === 0) { writeFileSync(resultsPath, JSON.stringify([...resultMap.values()], null, 2)); await sleep(3000 + Math.random() * 2000) }
    else await sleep(800 + Math.random() * 1700)
  }
  writeFileSync(resultsPath, JSON.stringify([...resultMap.values()], null, 2))
  const f = [...resultMap.values()]
  console.log(`\n-- Final (${f.length} tours) --`)
  console.log(`  Includes: ${f.filter((r) => r.parsed.includes.length > 0).length}`)
  console.log(`  Excludes: ${f.filter((r) => r.parsed.excludes.length > 0).length}`)
  console.log(`  Itinerary: ${f.filter((r) => r.parsed.itinerary.length > 0).length}`)
  console.log(`  Updated: ${updated}, Failed: ${failed}`)
}
main().catch(console.error)
