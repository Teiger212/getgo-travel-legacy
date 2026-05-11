/**
 * Extract cabin types from cached vietnamescape source markdown.
 *
 * Reads scripts/output/source-cache/<slug>.md for every vietnamescape cruise.
 * Parses the `### Cabin & Rates` section into structured cabin entries.
 * Writes scripts/output/vietnamescape-cabins.json.
 *
 * Run: pnpm exec tsx scripts/extract-vietnamescape-cabins.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

type ExtractedCabin = {
  name: string
  sizeText: string | null
  viewType: string | null
  bedType: string | null
  hasBalcony: boolean
  sourceThumbUrl: string | null
  rawBullets: string[]
  unmatchedBullets: string[]
}

type CruiseResult = {
  slug: string
  sourceUrl: string
  cabinTypes: ExtractedCabin[]
  warnings: string[]
}

const VIETNAMESCAPE_PREFIX = "https://www.vietnamescapetours.com/cruise/"

const SIZE_RE = /(\d+(?:\.\d+)?)\s*(?:m²|sqm|sq\s*m|m2)/i
const VIEW_RE = /^([A-Za-z]+(?:\s+[A-Za-z]+)?\s+view)$/i
const BED_RE = /\b(king\s+bed|queen\s+bed|twin\s+bed|double(?:\/twin)?|double\s+bed)\b/i
const OCCUPANCY_RE = /^(family|triple|quadruple|connecting)$/i
const BALCONY_RE = /\b(?:room\s+with\s+balcony|private\s+balcony|balcony|terrace)\b/i

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ")
}

function normalizeBed(raw: string): string {
  const r = raw.toLowerCase().trim()
  if (r === "double/twin" || r === "double") return "Double/twin"
  if (r === "king bed") return "King bed"
  if (r === "queen bed") return "Queen bed"
  if (r === "twin bed") return "Twin bed"
  if (r === "double bed") return "Double bed"
  return titleCase(r)
}

function classifyBullet(bullet: string): {
  matched: boolean
  size?: string
  view?: string
  bed?: string
  balcony?: boolean
} {
  const trimmed = bullet.trim()
  if (!trimmed || /^more\s+info$/i.test(trimmed)) return { matched: true }

  const sizeMatch = SIZE_RE.exec(trimmed)
  if (sizeMatch) return { matched: true, size: `${sizeMatch[1]} m²` }

  const viewMatch = VIEW_RE.exec(trimmed)
  if (viewMatch) return { matched: true, view: titleCase(viewMatch[1]) }

  const bedMatch = BED_RE.exec(trimmed)
  if (bedMatch) return { matched: true, bed: normalizeBed(bedMatch[1]) }

  const occMatch = OCCUPANCY_RE.exec(trimmed)
  if (occMatch) return { matched: true, bed: `${titleCase(occMatch[1])} occupancy` }

  if (BALCONY_RE.test(trimmed)) return { matched: true, balcony: true }

  return { matched: false }
}

function looksLikeImageUrl(url: string | null): boolean {
  if (!url) return false
  return /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url)
}

function parseSourceMarkdown(
  md: string,
  _slug: string,
): { cabins: ExtractedCabin[]; warnings: string[] } {
  const warnings: string[] = []

  const startMatch = /^###\s+Cabin\s+&\s+Rates\b/m.exec(md)
  if (!startMatch) {
    warnings.push("No '### Cabin & Rates' section found")
    return { cabins: [], warnings }
  }
  const startIdx = startMatch.index
  const tail = md.slice(startIdx)
  const endRe = /\n(?:- \[Overview\]|### Overview\b|### Itinerary\b|### Inclusions\b|### Reviews\b)/
  const endMatch = endRe.exec(tail)
  const section = endMatch ? tail.slice(0, endMatch.index) : tail

  const lines = section.split("\n")
  const cabins: ExtractedCabin[] = []
  let pendingImage: string | null = null
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)/.exec(line)
    if (imgMatch) {
      pendingImage = imgMatch[2] || null
      i++
      continue
    }
    const nameMatch = /^###\s+(?!Cabin\s+&\s+Rates)(.+)$/.exec(line)
    if (nameMatch) {
      const name = nameMatch[1].trim()
      const bullets: string[] = []
      let j = i + 1
      while (j < lines.length) {
        const next = lines[j]
        if (/^###\s+/.test(next) || /^!\[/.test(next) || /^- \[Overview\]/.test(next)) break
        const b = /^-\s+(.+)$/.exec(next)
        if (b) bullets.push(b[1].trim())
        j++
      }

      let size: string | null = null
      let view: string | null = null
      let bed: string | null = null
      let balcony = false
      const unmatched: string[] = []
      for (const b of bullets) {
        const c = classifyBullet(b)
        if (!c.matched) {
          unmatched.push(b)
          continue
        }
        if (c.size) size = c.size
        if (c.view) view = c.view
        if (c.bed) bed = c.bed
        if (c.balcony) balcony = true
      }

      if (!balcony && /balcony|terrace/i.test(name)) balcony = true

      const image = looksLikeImageUrl(pendingImage) ? pendingImage : null
      if (!image && pendingImage)
        warnings.push(`Cabin '${name}' image URL malformed: ${pendingImage}`)
      if (!image) warnings.push(`Cabin '${name}' has no image`)
      if (!size) warnings.push(`Cabin '${name}' missing size`)
      if (!view) warnings.push(`Cabin '${name}' missing view`)
      if (!bed) warnings.push(`Cabin '${name}' missing bed type`)

      cabins.push({
        name,
        sizeText: size,
        viewType: view,
        bedType: bed,
        hasBalcony: balcony,
        sourceThumbUrl: image,
        rawBullets: bullets,
        unmatchedBullets: unmatched,
      })

      pendingImage = null
      i = j
      continue
    }
    i++
  }

  return { cabins, warnings }
}

function main() {
  const urlMapPath = resolve(process.cwd(), "scripts/output/source-url-map.json")
  const urlMap: Record<string, string> = JSON.parse(readFileSync(urlMapPath, "utf-8"))

  const vietnamescapeEntries = Object.entries(urlMap).filter(
    ([key, url]) => key.startsWith("cruise:") && url.startsWith(VIETNAMESCAPE_PREFIX),
  )

  console.log(`Vietnamescape cruises in URL map: ${vietnamescapeEntries.length}\n`)

  const results: CruiseResult[] = []
  const allWarnings: string[] = []
  let totalCabins = 0
  let cruisesWithCabins = 0
  let cabinsMissingImage = 0
  let cabinsMissingSize = 0

  for (const [key, sourceUrl] of vietnamescapeEntries) {
    const slug = key.replace(/^cruise:/, "")
    const cachePath = resolve(process.cwd(), `scripts/output/source-cache/${slug}.md`)
    if (!existsSync(cachePath)) {
      const w = `[${slug}] cache file missing: ${cachePath}`
      console.warn(w)
      allWarnings.push(w)
      results.push({ slug, sourceUrl, cabinTypes: [], warnings: ["cache file missing"] })
      continue
    }

    const md = readFileSync(cachePath, "utf-8")
    const { cabins, warnings } = parseSourceMarkdown(md, slug)
    if (cabins.length > 0) cruisesWithCabins++
    totalCabins += cabins.length
    for (const c of cabins) {
      if (!c.sourceThumbUrl) cabinsMissingImage++
      if (!c.sizeText) cabinsMissingSize++
    }
    if (warnings.length) {
      for (const w of warnings) allWarnings.push(`[${slug}] ${w}`)
    }
    results.push({ slug, sourceUrl, cabinTypes: cabins, warnings })
  }

  const outDir = resolve(process.cwd(), "scripts/output")
  mkdirSync(outDir, { recursive: true })
  const outPath = resolve(outDir, "vietnamescape-cabins.json")
  writeFileSync(outPath, JSON.stringify({ results }, null, 2))

  console.log(`\n=== Extraction summary ===`)
  console.log(`Cruises processed:     ${results.length}`)
  console.log(`Cruises with cabins:   ${cruisesWithCabins}`)
  console.log(`Total cabins:          ${totalCabins}`)
  console.log(`Cabins missing image:  ${cabinsMissingImage}`)
  console.log(`Cabins missing size:   ${cabinsMissingSize}`)
  console.log(`Total warnings:        ${allWarnings.length}`)
  console.log(`\nWrote: ${outPath}`)

  if (allWarnings.length) {
    console.log(`\nFirst 30 warnings:`)
    for (const w of allWarnings.slice(0, 30)) console.log(`  - ${w}`)
  }
}

main()
