/**
 * Geography-aware region audit for tours.
 *
 * Unlike the keyword-based crosscheck, this script:
 * 1. Distinguishes departure points from destinations
 * 2. Uses real province→region mapping
 * 3. Understands common Vietnamese tour naming patterns
 *
 * Reads:  scripts/output/tours-current.json
 * Writes: scripts/output/region-audit-geo.json   (full audit)
 *         scripts/output/region-fixes-geo.json    (only fixes needed)
 */
import { readFileSync, writeFileSync } from "fs"
import { resolve } from "path"

// ── Province/Place → Region (source of truth) ──────────────────────────

const PLACE_TO_REGION: Record<string, string> = {
  // halong — Quang Ninh
  "ha long": "halong",
  halong: "halong",
  "quang ninh": "halong",
  "cat ba": "halong",
  "bai tu long": "halong",
  "lan ha": "halong",
  "tuan chau": "halong",
  "ti top": "halong",
  "sung sot": "halong",
  "surprise cave": "halong",
  "titop": "halong",
  "ha long bay": "halong",

  // hanoi — Hanoi metro
  hanoi: "hanoi",
  "ha noi": "hanoi",
  "old quarter": "hanoi",
  "hoan kiem": "hanoi",
  "west lake": "hanoi",
  "bat trang": "hanoi",
  "duong lam": "hanoi",
  "hai phong": "hanoi",

  // sapa & Northwest — Lao Cai, Lai Chau, Yen Bai, Son La, Dien Bien, Hoa Binh
  sapa: "sapa",
  "sa pa": "sapa",
  "bac ha": "sapa",
  "lao cai": "sapa",
  "mu cang chai": "sapa",
  "ha giang": "northeast", // Ha Giang is actually northeast
  "dong van": "northeast",
  "ma pi leng": "northeast",
  "meo vac": "northeast",
  "mai chau": "sapa",
  "mai hich": "sapa",
  "hoa binh": "sapa",
  "moc chau": "sapa",
  "dien bien": "sapa",
  "dien bien phu": "sapa",
  "lai chau": "sapa",
  "yen bai": "sapa",
  "son la": "sapa",
  "pu luong": "sapa", // Thanh Hoa but on the northwest circuit
  fansipan: "sapa",

  // northeast — Cao Bang, Bac Kan, Ha Giang, Lang Son, Thai Nguyen, Tuyen Quang, Phu Tho
  "cao bang": "northeast",
  "ban gioc": "northeast",
  "ban goc": "northeast", // common misspelling
  "pac bo": "northeast",
  "nguom ngao": "northeast",
  "ba be": "northeast",
  "bac kan": "northeast",
  "lang son": "northeast",
  "thai nguyen": "northeast",
  "tuyen quang": "northeast",
  "phu tho": "northeast",

  // ninhbinh — Ninh Binh, Ha Nam, Nam Dinh, Thai Binh, Thanh Hoa (coast)
  "ninh binh": "ninhbinh",
  "tam coc": "ninhbinh",
  "trang an": "ninhbinh",
  "bai dinh": "ninhbinh",
  "hoa lu": "ninhbinh",
  "cuc phuong": "ninhbinh",
  "mua cave": "ninhbinh",
  "van long": "ninhbinh",
  "thung nham": "ninhbinh",
  "phat diem": "ninhbinh",
  "tam chuc": "ninhbinh",

  // hue — Thua Thien Hue, Quang Tri, Quang Binh, Ha Tinh, Nghe An
  hue: "hue",
  "phong nha": "hue",
  "son doong": "hue",
  "paradise cave": "hue",
  dmz: "hue",
  "quang binh": "hue",
  "quang tri": "hue",
  "khe sanh": "hue",
  "vinh moc": "hue",
  vinh: "hue", // Nghe An capital
  "nghe an": "hue",
  "ha tinh": "hue",
  "thien mu": "hue",
  "imperial city": "hue",
  "imperial citadel": "hue",

  // hoian — Quang Nam, Da Nang, Quang Ngai
  "hoi an": "hoian",
  hoian: "hoian",
  "da nang": "hoian",
  danang: "hoian",
  "ba na hills": "hoian",
  "ba na": "hoian",
  "my son": "hoian",
  "golden bridge": "hoian",
  "marble mountain": "hoian",
  "marble mountains": "hoian",
  "cham islands": "hoian",
  "cham island": "hoian",
  "quang nam": "hoian",
  "quang ngai": "hoian",

  // centralHighlands — Dak Lak, Dak Nong, Gia Lai, Kon Tum, Lam Dong
  dalat: "centralHighlands",
  "da lat": "centralHighlands",
  "buon ma thuot": "centralHighlands",
  "central highlands": "centralHighlands",
  "central highland": "centralHighlands",
  "kon tum": "centralHighlands",
  pleiku: "centralHighlands",
  "gia lai": "centralHighlands",
  "dak lak": "centralHighlands",
  "dak nong": "centralHighlands",
  "lam dong": "centralHighlands",

  // southCoast — Khanh Hoa, Binh Dinh, Phu Yen, Ninh Thuan, Binh Thuan
  "nha trang": "southCoast",
  "quy nhon": "southCoast",
  "phu yen": "southCoast",
  "mui ne": "southCoast",
  "phan thiet": "southCoast",
  "cam ranh": "southCoast",
  "ninh thuan": "southCoast",
  "binh thuan": "southCoast",
  "phan rang": "southCoast",
  "khanh hoa": "southCoast",

  // hochiminh — HCMC area
  "ho chi minh": "hochiminh",
  saigon: "hochiminh",
  "sai gon": "hochiminh",
  hcmc: "hochiminh",
  "cu chi": "hochiminh",
  "cu chi tunnels": "hochiminh",
  "cao dai": "hochiminh",
  "tay ninh": "hochiminh",
  "vung tau": "hochiminh",
  "ba ria": "hochiminh",
  "long an": "hochiminh",

  // mekong — all delta provinces + Phu Quoc
  mekong: "mekong",
  "mekong delta": "mekong",
  "can tho": "mekong",
  "ben tre": "mekong",
  "vinh long": "mekong",
  "chau doc": "mekong",
  "my tho": "mekong",
  "cai rang": "mekong",
  "phu quoc": "mekong",
  "kien giang": "mekong",
  "dong thap": "mekong",
  "an giang": "mekong",
  "tien giang": "mekong",
  "tra vinh": "mekong",
  "soc trang": "mekong",
  "bac lieu": "mekong",
  "ca mau": "mekong",
  "cai be": "mekong",
  "sa dec": "mekong",
}

// Departure-point patterns — these are pickup/transit, NOT the tour's region
const DEPARTURE_PATTERNS = [
  /\bfrom\s+(hanoi|saigon|ho chi minh|hcmc|da nang|hoi an|hue|sapa)\b/i,
  /\bdepart(?:s|ing|ure)?\s+(?:from\s+)?(hanoi|saigon|ho chi minh|hcmc|da nang|hoi an|hue|sapa)\b/i,
  /\bpick\s*up\s+(?:from\s+|in\s+)?(hanoi|saigon|ho chi minh|hcmc|da nang|hoi an|hue|sapa)\b/i,
  /\b(hanoi|saigon|ho chi minh|hcmc)\s+to\s+/i,
  /\b(hanoi|saigon|ho chi minh|hcmc)\s+pickup\b/i,
]

// "X to Y" patterns — first city is departure, second is destination
const X_TO_Y_PATTERN = /\b(hanoi|saigon|ho chi minh|hcmc|da nang|hue|sapa)\s+to\s+(.*)/i

// Tours named "Hanoi - Sapa" or "Hanoi Sapa 5 days" — Hanoi is the departure hub
// The actual destination is the non-hub city
const HUB_CITIES = new Set(["hanoi", "hochiminh"])

// For multi-destination tours where one region is a hub city and the tour
// is named "Hub + Destination", the destination wins
function isHubRegion(region: string): boolean {
  return HUB_CITIES.has(region)
}

// Strip Vietnamese diacritics
function norm(str: string | null | undefined): string {
  if (!str) return ""
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
}

interface Tour {
  _id: string
  internalName: string
  slug: string
  region: string | null
  destinations: string[] | null
  countries: string[] | null
  durationDays: number | null
  enName: string | null
}

interface AuditResult {
  _id: string
  internalName: string
  slug: string
  currentRegion: string | null
  correctRegion: string | null
  confidence: "high" | "medium" | "needs-review"
  reasoning: string
  allDetectedRegions: string[]
  departureOnly: string[]
}

function detectRegions(text: string): { destination: string[]; departure: string[] } {
  const normed = norm(text)
  const allMatches = new Map<string, string>() // region → matched keyword

  for (const [keyword, region] of Object.entries(PLACE_TO_REGION)) {
    // Word boundary match to avoid "ba na" matching inside longer words
    const re = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`)
    if (re.test(normed)) {
      // If we already have this region from a more specific keyword, keep it
      if (!allMatches.has(region) || keyword.length > (allMatches.get(region)?.length ?? 0)) {
        allMatches.set(region, keyword)
      }
    }
  }

  // Identify which are departure-only
  const departureRegions = new Set<string>()
  for (const pattern of DEPARTURE_PATTERNS) {
    const match = text.match(pattern)
    if (match) {
      const city = norm(match[1] || match[2] || "")
      const region = PLACE_TO_REGION[city]
      if (region) departureRegions.add(region)
    }
  }

  const destination: string[] = []
  const departure: string[] = []

  for (const [region] of allMatches) {
    if (departureRegions.has(region) && allMatches.size > 1) {
      // Only mark as departure-only if there are OTHER regions detected
      departure.push(region)
    } else {
      destination.push(region)
    }
  }

  return { destination, departure }
}

function auditTour(tour: Tour): AuditResult {
  const { _id, internalName, slug, region, destinations, countries, enName } = tour

  // Special case: Mekong river cruises (Saigon↔Phnom Penh) are mekong region
  const allText = `${internalName} ${enName} ${slug}`.toLowerCase()
  if (
    (allText.includes("phnom penh") || allText.includes("mekong")) &&
    (allText.includes("cruise") || allText.includes("river"))
  ) {
    return {
      _id, internalName, slug,
      currentRegion: region,
      correctRegion: "mekong",
      confidence: "high",
      reasoning: "Mekong river cruise (Saigon↔Phnom Penh pattern)",
      allDetectedRegions: ["mekong"],
      departureOnly: [],
    }
  }

  // Combine all text signals
  const texts = [internalName, enName, slug?.replace(/-/g, " "), ...(destinations || [])].filter(
    Boolean,
  ) as string[]
  const combined = texts.join(" | ")

  const { destination, departure } = detectRegions(combined)

  // Multi-country tours
  const isMultiCountry =
    countries &&
    countries.length > 1 &&
    countries.some((c) => !c.toLowerCase().includes("vietnam"))

  // Determine correct region
  let correctRegion: string | null = null
  let confidence: "high" | "medium" | "needs-review" = "needs-review"
  let reasoning = ""

  if (destination.length === 1) {
    correctRegion = destination[0]
    confidence = "high"
    reasoning = `Single destination region detected: ${correctRegion}`
  } else if (destination.length > 1) {
    // Multi-destination: pick the PRIMARY destination, not the departure hub
    const nameLower = norm(internalName || "")
    const slugLower = norm(slug)

    // Filter out hub cities if there are non-hub destinations
    const nonHub = destination.filter((r) => !isHubRegion(r))
    const candidates = nonHub.length > 0 ? nonHub : destination

    if (candidates.length === 1) {
      // Clear winner after removing hubs
      correctRegion = candidates[0]
      confidence = "medium"
      reasoning = `Multi-destination [${destination.join(", ")}], non-hub destination: ${candidates[0]}`
    } else {
      // Score each by how early/prominently it appears in the name
      let best: string | null = null
      let bestScore = -1
      for (const r of candidates) {
        let score = 0
        for (const [keyword, reg] of Object.entries(PLACE_TO_REGION)) {
          if (reg !== r) continue
          const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
          const re = new RegExp(`\\b${escaped}\\b`)
          if (re.test(nameLower)) score += 3
          if (re.test(slugLower)) score += 2
        }
        // Penalize hub cities even if they appear in name
        if (isHubRegion(r)) score -= 2
        if (score > bestScore) {
          bestScore = score
          best = r
        }
      }

      if (best && bestScore > 0) {
        correctRegion = best
        confidence = "medium"
        reasoning = `Multi-destination [${destination.join(", ")}], primary in name: ${best}`
      } else if (candidates.length <= 3) {
        // Small number of regions, still pick best non-hub
        correctRegion = candidates[0]
        confidence = "needs-review"
        reasoning = `Multi-destination [${destination.join(", ")}], best guess: ${candidates[0]}`
      } else {
        // Too many regions (countrywide tour) — can't determine primary
        correctRegion = null
        confidence = "needs-review"
        reasoning = `Multi-destination [${destination.join(", ")}], unable to determine primary (countrywide tour?)`
      }
    }
  } else if (departure.length > 0) {
    // Only departure cities detected, no destination
    correctRegion = departure[0]
    confidence = "needs-review"
    reasoning = `Only departure cities detected [${departure.join(", ")}], no clear destination`
  } else {
    confidence = "needs-review"
    reasoning = `No recognizable Vietnamese destination in: "${combined.slice(0, 120)}"`
  }

  if (isMultiCountry && correctRegion) {
    reasoning += ` (multi-country: ${countries!.join(", ")})`
  }

  // Countrywide tour heuristic: if name/slug contains generic Vietnam tour keywords
  // and we detected 3+ regions, don't auto-fix — these are inherently multi-region
  const nameSlug = norm(`${internalName} ${slug}`)
  const countrywidePhrases = [
    "vietnam tour", "vietnam discovery", "vietnam highlight", "vietnam classic",
    "vietnam adventure", "vietnam essential", "vietnam itinerary", "vietnam package",
    "best of vietnam", "explore vietnam", "around vietnam", "vietnam in style",
    "north to south", "south to north", "hanoi to ho chi minh", "ho chi minh to hanoi",
    "saigon to hanoi", "hanoi to saigon", "honeymoon vietnam",
    "southern vietnam", "northern vietnam", "central vietnam",
    "highlights of vietnam", "family highlights",
  ]
  const isCountrywide = countrywidePhrases.some((p) => nameSlug.includes(p))
  if (isCountrywide && destination.length >= 3 && confidence !== "high") {
    confidence = "needs-review"
    reasoning = `Countrywide tour pattern detected [${destination.join(", ")}] — ${reasoning}`
  }

  return {
    _id,
    internalName,
    slug,
    currentRegion: region,
    correctRegion,
    confidence,
    reasoning,
    allDetectedRegions: [...destination, ...departure],
    departureOnly: departure,
  }
}

function main() {
  const inputPath = resolve(__dirname, "output/tours-current.json")
  const tours: Tour[] = JSON.parse(readFileSync(inputPath, "utf-8"))
  console.log(`Auditing ${tours.length} tours...\n`)

  const results = tours.map(auditTour)

  // Deduplicate by slug (same tour, multiple languages share same parent)
  // They should all have the same region, so we only need unique slugs
  const bySlug = new Map<string, AuditResult>()
  for (const r of results) {
    if (!bySlug.has(r.slug)) bySlug.set(r.slug, r)
  }
  const unique = [...bySlug.values()]

  // Identify fixes needed
  const fixes = unique.filter(
    (r) => r.correctRegion && r.correctRegion !== r.currentRegion && r.confidence !== "needs-review",
  )
  const needsReview = unique.filter((r) => r.confidence === "needs-review")
  const correct = unique.filter(
    (r) => r.correctRegion === r.currentRegion && r.confidence !== "needs-review",
  )
  const noRegionNow = unique.filter((r) => !r.currentRegion && r.correctRegion)

  console.log(`Unique tours (by slug): ${unique.length}`)
  console.log(`  Correct: ${correct.length}`)
  console.log(`  Need fixing: ${fixes.length}`)
  console.log(`  Needs review: ${needsReview.length}`)
  console.log(`  Currently no region but detectable: ${noRegionNow.length}`)

  if (fixes.length > 0) {
    console.log(`\n── Fixes needed ──`)
    for (const f of fixes) {
      console.log(
        `  ${f.slug}: ${f.currentRegion || "(none)"} → ${f.correctRegion} [${f.confidence}] ${f.reasoning}`,
      )
    }
  }

  if (needsReview.length > 0) {
    console.log(`\n── Needs review (${needsReview.length}) ──`)
    for (const r of needsReview.slice(0, 20)) {
      console.log(`  ${r.slug}: ${r.currentRegion || "(none)"} — ${r.reasoning}`)
    }
    if (needsReview.length > 20) console.log(`  ... and ${needsReview.length - 20} more`)
  }

  // Write outputs
  const auditPath = resolve(__dirname, "output/region-audit-geo.json")
  writeFileSync(auditPath, JSON.stringify(unique, null, 2))
  console.log(`\nFull audit: ${auditPath}`)

  const fixesPath = resolve(__dirname, "output/region-fixes-geo.json")
  const fixesData = fixes.map((f) => ({
    _id: f._id,
    slug: f.slug,
    internalName: f.internalName,
    currentRegion: f.currentRegion,
    correctRegion: f.correctRegion,
    confidence: f.confidence,
    reasoning: f.reasoning,
  }))
  writeFileSync(fixesPath, JSON.stringify(fixesData, null, 2))
  console.log(`Fixes only: ${fixesPath}`)
}

main()
