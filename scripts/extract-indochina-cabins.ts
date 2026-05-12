/**
 * Extract cabin data from rendered indochinatoday HTML.
 *
 * Per cruise, depending on classification category:
 *   - accordion / both: walk [id^="accordion-item-"] elements → name + image gallery
 *   - headings-only / narrative / both: scan H2-H4 cabin/suite/room headings →
 *     name + nearby image + following paragraph (description) + size/view/bed
 *     parsed from the description text.
 *
 * Output: scripts/output/indochina-cabins.json
 *
 * Run: pnpm exec tsx scripts/extract-indochina-cabins.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { JSDOM } from "jsdom"

const SIZE_RE = /(\d+(?:\.\d+)?)\s*(?:m²|sqm|m2|sq\s*m|square\s*met)/i
const BED_RE = /\b(king\s+bed|queen\s+bed|twin\s+bed|double\s+bed|double\/twin|double|twin)\b/i
const VIEW_RE =
  /\b((?:ocean|sea|bay|garden|panoramic|mountain|city|harbour|harbor|island|cove)\s+view)\b/i
const BALCONY_RE =
  /\b(?:private\s+balcony|with\s+balcony|room\s+with\s+balcony|private\s+terrace|terrace)\b/i

type ExtractedCabin = {
  name: string
  sizeText: string | null
  viewType: string | null
  bedType: string | null
  hasBalcony: boolean
  description: string | null
  sourceThumbUrl: string | null
  galleryImageCount: number
  rawTextSnippet: string
}

type CruiseResult = {
  slug: string
  sourceUrl: string
  category: string
  cabinTypes: ExtractedCabin[]
  warnings: string[]
}

type Classification = { results: Array<{ slug: string; category: string; sourceUrl: string }> }

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ")
}

function normalizeBed(raw: string): string {
  const r = raw.toLowerCase().trim()
  if (r === "double/twin" || r === "double" || r === "twin") return "Double/twin"
  if (r === "king bed") return "King bed"
  if (r === "queen bed") return "Queen bed"
  if (r === "twin bed") return "Twin bed"
  if (r === "double bed") return "Double bed"
  return titleCase(r)
}

function parseSpecs(text: string): {
  size: string | null
  view: string | null
  bed: string | null
  balcony: boolean
} {
  const sizeMatch = SIZE_RE.exec(text)
  const viewMatch = VIEW_RE.exec(text)
  const bedMatch = BED_RE.exec(text)
  const balcony = BALCONY_RE.test(text)
  return {
    size: sizeMatch ? `${sizeMatch[1]} m²` : null,
    view: viewMatch ? titleCase(viewMatch[1]) : null,
    bed: bedMatch ? normalizeBed(bedMatch[1]) : null,
    balcony,
  }
}

function isCabinLikeName(name: string): boolean {
  const n = name.toLowerCase().trim()
  if (n.length > 100 || n.length < 4) return false
  // Reject generic section / aggregator headings
  if (
    /^(cabins?|suites?|rooms?|accommodation|cabin\s*&|reviews|itinerary|cancel\s+reply|be\s+the\s+first)/i.test(
      n,
    )
  )
    return false
  // Reject aggregator-style names ("X Cruise Cabins", "Private Cabins & Facilities", "Private Cabins Onboard", "Cabins & Onboard Facilities", "X Cabins")
  if (/\bcabins?\s+(?:&|and)\s+(?:facilities|onboard|amenities)/i.test(n)) return false
  if (/\bprivate\s+cabins?\b/i.test(n)) return false
  if (/cruise\s+cabins\s*$/i.test(n)) return false
  if (/\bcabins\s+(?:&|and|on|onboard)\b/i.test(n)) return false
  if (/days?\s+\d+\s+nights?\s+cabins/i.test(n)) return false
  // Must contain a cabin-related word
  return /cabin|suite|room|deluxe|junior|senior|royal|presidential|executive|ambassador|signature|grand|ocean|terrace|balcony|family|premium/i.test(
    n,
  )
}

function cleanName(name: string): string {
  // Strip leading whitespace, emoji, variation selectors (U+FE0E/FE0F), and
  // ZWJ (U+200D)/zero-width joiner chars. Then strip them anywhere.
  // Use explicit codepoint sets to avoid surrogate ambiguity.
  let s = name
    // biome-ignore lint/suspicious/noMisleadingCharacterClass: intentional combining-mark strip
    .replace(/^[\s​-‍︀-️\p{Extended_Pictographic}]+/u, "")
    // biome-ignore lint/suspicious/noMisleadingCharacterClass: intentional combining-mark strip
    .replace(/[​-‍︀-️]+/gu, "")
    .trim()
  // Strip trailing punctuation artifacts (": " or " :" or ".")
  s = s.replace(/[\s:.]+$/g, "").trim()
  // If entire name is ALL CAPS (>3 chars), convert to title case for readability.
  if (s.length > 3 && s === s.toUpperCase() && /[A-Z]/.test(s)) {
    s = s.toLowerCase().replace(/\b([a-z])/g, (_m, c: string) => c.toUpperCase())
  }
  return s
}

function gatherDescription(el: Element): { paragraph: string; nearbyText: string } {
  // Walk forward siblings until next heading; collect paragraph text.
  const buf: string[] = []
  let cur = el.nextElementSibling
  let limit = 12
  while (cur && limit-- > 0) {
    if (/^H[1-6]$/.test(cur.tagName)) break
    const txt = (cur.textContent || "").trim()
    if (txt) buf.push(txt)
    cur = cur.nextElementSibling
  }
  const paragraph = buf.join(" ").replace(/\s+/g, " ").trim().slice(0, 800)
  // Also include the heading element's own text (sometimes name carries specs like "30 m² | Double/twin | Sea view | Second Deck")
  const headingText = (el.textContent || "").trim()
  // Include heading nextSibling text node too
  return { paragraph, nearbyText: `${headingText} ${paragraph}` }
}

function findNearbyImage(el: Element): string | null {
  // Search forward up to 8 siblings or descendants for an <img>.
  let cur: Element | null = el
  for (let i = 0; i < 10 && cur; i++) {
    const img = cur.querySelector?.("img")
    if (img) {
      const src = img.getAttribute("data-src") || img.getAttribute("src") || ""
      if (src && /\.(jpe?g|png|webp)/i.test(src) && !src.includes("lazy_placeholder")) {
        return src.startsWith("//") ? `https:${src}` : src
      }
    }
    cur = cur.nextElementSibling
  }
  // Fallback: search backward 4 siblings (sometimes image precedes heading)
  cur = el.previousElementSibling
  for (let i = 0; i < 4 && cur; i++) {
    const img = cur.querySelector?.("img")
    if (img) {
      const src = img.getAttribute("data-src") || img.getAttribute("src") || ""
      if (src && /\.(jpe?g|png|webp)/i.test(src) && !src.includes("lazy_placeholder")) {
        return src.startsWith("//") ? `https:${src}` : src
      }
    }
    cur = cur.previousElementSibling
  }
  return null
}

function extractRoomInfoCabins(doc: Document): ExtractedCabin[] {
  // Orchid-style: <p><strong><span>Premium Suite Balcony Room Info:</span></strong></p>
  // followed by <ul><li><strong>Area</strong>: 45 m²</li>...</ul>
  const cabins: ExtractedCabin[] = []
  const seen = new Set<string>()
  const candidates = Array.from(doc.querySelectorAll("p strong span, p strong, span, strong"))
  for (const el of candidates) {
    const txt = (el.textContent || "").trim()
    const m = /^(.+?)\s+(?:Room\s+Info|Cabin\s+Info)\s*:?\s*$/i.exec(txt)
    if (!m) continue
    const name = cleanName(m[1])
    if (!name || !isCabinLikeName(name)) continue
    if (seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())

    // Walk forward to find a following <ul> sibling at the nearest container level.
    let host: Element | null = el
    while (host && host.tagName !== "P") host = host.parentElement
    if (!host) host = el

    let probe: Element | null = host.nextElementSibling
    let bulletText = ""
    let imgUrl: string | null = null
    let depth = 12
    while (probe && depth-- > 0) {
      if (probe.tagName === "UL" || probe.tagName === "OL") {
        bulletText = (probe.textContent || "").trim()
        break
      }
      // Sometimes the bullets are nested in a wrapper div.
      const ul = probe.querySelector?.("ul, ol")
      if (ul) {
        bulletText = (ul.textContent || "").trim()
        break
      }
      probe = probe.nextElementSibling
    }
    // Search nearby for image (forward + within same section)
    let imgProbe: Element | null = host.previousElementSibling
    for (let i = 0; i < 6 && imgProbe; i++) {
      const img = imgProbe.querySelector?.("img")
      if (img) {
        const src = img.getAttribute("data-src") || img.getAttribute("src") || ""
        if (src && /\.(jpe?g|png|webp)/i.test(src) && !src.includes("lazy_placeholder")) {
          imgUrl = src.startsWith("//") ? `https:${src}` : src
          break
        }
      }
      imgProbe = imgProbe.previousElementSibling
    }
    if (!imgUrl) {
      imgProbe = host.nextElementSibling
      for (let i = 0; i < 6 && imgProbe; i++) {
        const img = imgProbe.querySelector?.("img")
        if (img) {
          const src = img.getAttribute("data-src") || img.getAttribute("src") || ""
          if (src && /\.(jpe?g|png|webp)/i.test(src) && !src.includes("lazy_placeholder")) {
            imgUrl = src.startsWith("//") ? `https:${src}` : src
            break
          }
        }
        imgProbe = imgProbe.nextElementSibling
      }
    }

    const specs = parseSpecs(bulletText)
    cabins.push({
      name,
      sizeText: specs.size,
      viewType: specs.view,
      bedType: specs.bed,
      hasBalcony: specs.balcony || /balcony|terrace/i.test(name),
      description: bulletText.slice(0, 600) || null,
      sourceThumbUrl: imgUrl,
      galleryImageCount: imgUrl ? 1 : 0,
      rawTextSnippet: bulletText.slice(0, 240),
    })
  }
  return cabins
}

function extractAccordionCabins(doc: Document): ExtractedCabin[] {
  const cabins: ExtractedCabin[] = []
  const items = doc.querySelectorAll('[id^="accordion-item-"], .accordion-item')
  const seen = new Set<string>()
  for (const item of items) {
    // Find title
    const titleEl =
      item.querySelector(".accordion-title span") ||
      item.querySelector(".accordion-title") ||
      item.querySelector("a")
    const rawName = (titleEl?.textContent || "").trim()
    const name = cleanName(rawName)
    if (!name || !isCabinLikeName(name)) continue
    if (seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())

    // First image inside the accordion item
    const img = item.querySelector("img")
    let thumb: string | null = null
    let galleryCount = 0
    if (img) {
      const imgs = item.querySelectorAll("img")
      for (const i of imgs) {
        const src = i.getAttribute("data-src") || i.getAttribute("src") || ""
        if (src && /\.(jpe?g|png|webp)/i.test(src) && !src.includes("lazy_placeholder")) {
          if (!thumb) thumb = src.startsWith("//") ? `https:${src}` : src
          galleryCount++
        }
      }
    }

    // Specs from accordion item body text
    const bodyText = (item.textContent || "").slice(0, 1000)
    const specs = parseSpecs(bodyText)

    cabins.push({
      name,
      sizeText: specs.size,
      viewType: specs.view,
      bedType: specs.bed,
      hasBalcony: specs.balcony || /balcony|terrace/i.test(name),
      description: null,
      sourceThumbUrl: thumb,
      galleryImageCount: galleryCount,
      rawTextSnippet: bodyText.slice(0, 240),
    })
  }
  return cabins
}

function extractHeadingCabins(doc: Document): ExtractedCabin[] {
  const cabins: ExtractedCabin[] = []
  const seen = new Set<string>()
  const heads = doc.querySelectorAll("h2, h3, h4, h5")
  for (const h of heads) {
    const rawName = (h.textContent || "").trim()
    const name = cleanName(rawName)
    if (!name || !isCabinLikeName(name)) continue
    if (seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())

    const { paragraph, nearbyText } = gatherDescription(h)
    const specs = parseSpecs(nearbyText)
    const thumb = findNearbyImage(h)

    cabins.push({
      name,
      sizeText: specs.size,
      viewType: specs.view,
      bedType: specs.bed,
      hasBalcony: specs.balcony || /balcony|terrace/i.test(name),
      description: paragraph || null,
      sourceThumbUrl: thumb,
      galleryImageCount: thumb ? 1 : 0,
      rawTextSnippet: nearbyText.slice(0, 240),
    })
  }
  return cabins
}

function mergeCabins(primary: ExtractedCabin[], secondary: ExtractedCabin[]): ExtractedCabin[] {
  // Merge by name (case-insensitive). Primary wins, secondary fills gaps.
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
  const map = new Map<string, ExtractedCabin>()
  for (const c of primary) map.set(norm(c.name), { ...c })
  for (const c of secondary) {
    const k = norm(c.name)
    const existing = map.get(k)
    if (existing) {
      existing.sizeText ||= c.sizeText
      existing.viewType ||= c.viewType
      existing.bedType ||= c.bedType
      if (c.hasBalcony) existing.hasBalcony = true
      existing.description ||= c.description
      existing.sourceThumbUrl ||= c.sourceThumbUrl
      if (c.galleryImageCount > existing.galleryImageCount)
        existing.galleryImageCount = c.galleryImageCount
    } else {
      map.set(k, { ...c })
    }
  }
  return Array.from(map.values())
}

function extractOne(slug: string, sourceUrl: string, category: string, html: string): CruiseResult {
  const warnings: string[] = []
  const dom = new JSDOM(html)
  const doc = dom.window.document

  let cabins: ExtractedCabin[] = []
  if (category === "accordion" || category === "both") {
    const accCabins = extractAccordionCabins(doc)
    cabins = mergeCabins(cabins, accCabins)
  }
  if (category === "headings-only" || category === "narrative" || category === "both") {
    const hCabins = extractHeadingCabins(doc)
    cabins = mergeCabins(cabins, hCabins)
  }
  if (category === "narrative" || category === "both") {
    const riCabins = extractRoomInfoCabins(doc)
    cabins = mergeCabins(cabins, riCabins)
  }

  if (cabins.length === 0) {
    warnings.push("No cabins extracted despite non-minimal classification")
  }
  // Drop cabins that are missing both name and any signal
  cabins = cabins.filter((c) => c.name && (c.sourceThumbUrl || c.sizeText || c.description))
  // Sort: bigger size first (likely top-tier cabin), then alpha
  cabins.sort((a, b) => {
    const sa = a.sizeText ? parseInt(a.sizeText, 10) : 0
    const sb = b.sizeText ? parseInt(b.sizeText, 10) : 0
    if (sa !== sb) return sb - sa
    return a.name.localeCompare(b.name)
  })

  return {
    slug,
    sourceUrl,
    category,
    cabinTypes: cabins,
    warnings,
  }
}

async function main() {
  const classPath = resolve(process.cwd(), "scripts/output/indochina-classification.json")
  const cls: Classification = JSON.parse(readFileSync(classPath, "utf-8"))
  const targets = cls.results.filter(
    (r) =>
      r.category === "accordion" ||
      r.category === "narrative" ||
      r.category === "both" ||
      r.category === "headings-only",
  )

  const cacheDir = resolve(process.cwd(), "scripts/output/source-cache-rendered")
  const results: CruiseResult[] = []
  let totalCabins = 0
  const allWarnings: string[] = []

  for (const t of targets) {
    const htmlPath = resolve(cacheDir, `${t.slug}.html`)
    if (!existsSync(htmlPath)) {
      const w = `[${t.slug}] rendered cache missing`
      allWarnings.push(w)
      results.push({
        slug: t.slug,
        sourceUrl: t.sourceUrl,
        category: t.category,
        cabinTypes: [],
        warnings: [w],
      })
      continue
    }
    const html = readFileSync(htmlPath, "utf-8")
    const r = extractOne(t.slug, t.sourceUrl, t.category, html)
    results.push(r)
    totalCabins += r.cabinTypes.length
    if (r.warnings.length) {
      for (const w of r.warnings) allWarnings.push(`[${t.slug}] ${w}`)
    }
  }

  const outDir = resolve(process.cwd(), "scripts/output")
  mkdirSync(outDir, { recursive: true })
  const outPath = resolve(outDir, "indochina-cabins.json")
  writeFileSync(outPath, JSON.stringify({ results }, null, 2))

  console.log(`\n=== Extraction summary ===`)
  console.log(`Cruises processed:    ${results.length}`)
  console.log(`Cruises with cabins:  ${results.filter((r) => r.cabinTypes.length > 0).length}`)
  console.log(`Total cabins:         ${totalCabins}`)
  console.log(`Warnings:             ${allWarnings.length}`)

  // Per-cruise summary
  for (const r of results) {
    const filled = r.cabinTypes.filter((c) => c.sizeText || c.viewType || c.bedType).length
    console.log(
      `  ${r.slug.padEnd(60)} [${r.category.padEnd(13)}] cabins=${r.cabinTypes.length}, withSpecs=${filled}, imgs=${r.cabinTypes.filter((c) => c.sourceThumbUrl).length}`,
    )
  }
  console.log(`\nWrote: ${outPath}`)
  if (allWarnings.length) {
    console.log(`\nWarnings:`)
    for (const w of allWarnings.slice(0, 20)) console.log(`  - ${w}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
