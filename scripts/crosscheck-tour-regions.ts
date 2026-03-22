/**
 * Step 2: Local cross-check — compare destinations array against assigned region.
 * No API calls. Classifies each tour as:
 *   looks-correct | obvious-mismatch | multi-region | non-vietnam | needs-research
 *
 * Reads:  plans/tour-region-audit/input.json
 * Writes: plans/tour-region-audit/crosscheck.json
 */
import { readFileSync, writeFileSync } from "fs"
import { resolve } from "path"

// Destination keywords → region value (case-insensitive matching)
const DESTINATION_TO_REGION: Record<string, string> = {
  // halong
  "ha long": "halong",
  "halong": "halong",
  "quang ninh": "halong",
  "cat ba": "halong",
  "bai tu long": "halong",
  "lan ha": "halong",
  "tuan chau": "halong",
  // hanoi
  "hanoi": "hanoi",
  "ha noi": "hanoi",
  "old quarter": "hanoi",
  // sapa (& Northwest)
  "sapa": "sapa",
  "sa pa": "sapa",
  "bac ha": "sapa",
  "lao cai": "sapa",
  "mu cang chai": "sapa",
  "ha giang": "sapa",
  "mai chau": "sapa",
  "dien bien": "sapa",
  // northeast (Cao Bang & the Northeast)
  "cao bang": "northeast",
  "ban gioc": "northeast",
  "pac bo": "northeast",
  "nguom ngao": "northeast",
  "ba be": "northeast",
  "bac kan": "northeast",
  "lang son": "northeast",
  // ninhbinh
  "ninh binh": "ninhbinh",
  "tam coc": "ninhbinh",
  "trang an": "ninhbinh",
  "bai dinh": "ninhbinh",
  "hoa lu": "ninhbinh",
  "cuc phuong": "ninhbinh",
  "pu luong": "ninhbinh",
  // hue
  "hue": "hue",
  "phong nha": "hue",
  "dmz": "hue",
  "quang binh": "hue",
  "quang tri": "hue",
  // hoian
  "hoi an": "hoian",
  "hoian": "hoian",
  "da nang": "hoian",
  "danang": "hoian",
  "ba na hills": "hoian",
  "ba na": "hoian",
  "my son": "hoian",
  "golden bridge": "hoian",
  "marble mountains": "hoian",
  "cham islands": "hoian",
  // centralHighlands
  "dalat": "centralHighlands",
  "da lat": "centralHighlands",
  "buon ma thuot": "centralHighlands",
  "central highlands": "centralHighlands",
  "kon tum": "centralHighlands",
  "pleiku": "centralHighlands",
  // southCoast (Nha Trang & the South Coast)
  "nha trang": "southCoast",
  "quy nhon": "southCoast",
  "phu yen": "southCoast",
  "mui ne": "southCoast",
  "phan thiet": "southCoast",
  "cam ranh": "southCoast",
  "ninh thuan": "southCoast",
  "binh thuan": "southCoast",
  // hochiminh
  "ho chi minh": "hochiminh",
  "saigon": "hochiminh",
  "hcmc": "hochiminh",
  "cu chi": "hochiminh",
  "cu chi tunnels": "hochiminh",
  // mekong
  "mekong": "mekong",
  "mekong delta": "mekong",
  "can tho": "mekong",
  "ben tre": "mekong",
  "vinh long": "mekong",
  "chau doc": "mekong",
  "my tho": "mekong",
  "cai rang": "mekong",
  "phu quoc": "mekong",
  "kien giang": "mekong",
}

interface Tour {
  _id: string
  name: string
  slug: string
  region: string | null
  destinations: string[] | null
  countries: string[] | null
}

type Classification =
  | "looks-correct"
  | "obvious-mismatch"
  | "multi-region"
  | "non-vietnam"
  | "needs-research"

interface CrosscheckResult {
  _id: string
  name: string
  slug: string
  currentRegion: string | null
  classification: Classification
  matchedRegions: string[]
  suggestedRegion: string | null
  reason: string
}

// Strip Vietnamese diacritics for fuzzy matching
function removeDiacritics(str: string): string {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
}

function matchDestinationsToRegions(destinations: string[]): string[] {
  const matched = new Set<string>()
  for (const dest of destinations) {
    const lower = removeDiacritics(dest).toLowerCase()
    for (const [keyword, region] of Object.entries(DESTINATION_TO_REGION)) {
      if (lower.includes(keyword)) {
        matched.add(region)
      }
    }
  }
  return [...matched]
}

function classifyTour(tour: Tour): CrosscheckResult {
  const { _id, name, slug, region, destinations, countries } = tour

  // Check non-Vietnam first
  if (countries && countries.length > 0 && !countries.some((c) => c.toLowerCase().includes("vietnam"))) {
    return {
      _id, name, slug, currentRegion: region,
      classification: "non-vietnam",
      matchedRegions: [],
      suggestedRegion: null,
      reason: `Countries: ${countries.join(", ")} — no Vietnam`,
    }
  }

  // No destinations to cross-check
  if (!destinations || destinations.length === 0) {
    return {
      _id, name, slug, currentRegion: region,
      classification: "needs-research",
      matchedRegions: [],
      suggestedRegion: null,
      reason: "No destinations field to cross-check",
    }
  }

  const matchedRegions = matchDestinationsToRegions(destinations)

  // Also try matching from tour name
  const nameMatches = matchDestinationsToRegions([name])
  for (const r of nameMatches) {
    if (!matchedRegions.includes(r)) matchedRegions.push(r)
  }

  if (matchedRegions.length === 0) {
    return {
      _id, name, slug, currentRegion: region,
      classification: "needs-research",
      matchedRegions: [],
      suggestedRegion: null,
      reason: `Destinations [${destinations.join(", ")}] didn't match any known region keywords`,
    }
  }

  if (matchedRegions.length > 1) {
    // If the current region is among the matched regions, it's likely correct
    // (other matches are just departure cities or transit points)
    if (region && matchedRegions.includes(region)) {
      return {
        _id, name, slug, currentRegion: region,
        classification: "looks-correct",
        matchedRegions,
        suggestedRegion: null,
        reason: `Current region "${region}" is among matched regions [${matchedRegions.join(", ")}] — likely correct (others are departure/transit)`,
      }
    }
    // Current region is NOT among matched — genuinely multi-region or misassigned
    return {
      _id, name, slug, currentRegion: region,
      classification: "multi-region",
      matchedRegions,
      suggestedRegion: null,
      reason: `Spans regions: ${matchedRegions.join(", ")} (current "${region}" not among them)`,
    }
  }

  // Single region matched
  const matched = matchedRegions[0]
  if (matched === region) {
    return {
      _id, name, slug, currentRegion: region,
      classification: "looks-correct",
      matchedRegions,
      suggestedRegion: null,
      reason: `Destinations match current region "${region}"`,
    }
  }

  return {
    _id, name, slug, currentRegion: region,
    classification: "obvious-mismatch",
    matchedRegions,
    suggestedRegion: matched,
    reason: `Destinations point to "${matched}" but current region is "${region}"`,
  }
}

function main() {
  const inputPath = resolve(__dirname, "../plans/tour-region-audit/input.json")
  const tours: Tour[] = JSON.parse(readFileSync(inputPath, "utf-8"))
  console.log(`Cross-checking ${tours.length} tours...\n`)

  const initialResults = tours.map(classifyTour)

  // Second pass: if a tour is classified as "obvious-mismatch" but shares a slug
  // with a "looks-correct" sibling (same tour, different language), inherit that.
  // This handles CJK translations where destination is only "Hanoi" (departure city)
  // but the English sibling correctly matched its region from name keywords.
  const slugToCorrectRegion = new Map<string, string | null>()
  for (const r of initialResults) {
    if (r.classification === "looks-correct" && r.currentRegion) {
      slugToCorrectRegion.set(r.slug, r.currentRegion)
    }
  }

  const results = initialResults.map((r) => {
    if (
      (r.classification === "obvious-mismatch" || r.classification === "needs-research") &&
      slugToCorrectRegion.has(r.slug) &&
      slugToCorrectRegion.get(r.slug) === r.currentRegion
    ) {
      return {
        ...r,
        classification: "looks-correct" as Classification,
        reason: `Translation of correct tour (slug: ${r.slug})`,
      }
    }
    return r
  })

  // Summary
  const counts: Record<string, number> = {}
  for (const r of results) {
    counts[r.classification] = (counts[r.classification] || 0) + 1
  }
  console.log("Classification summary:")
  for (const [cls, count] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${cls}: ${count}`)
  }

  // Show mismatches
  const mismatches = results.filter((r) => r.classification === "obvious-mismatch")
  if (mismatches.length > 0) {
    console.log(`\nObvious mismatches (${mismatches.length}):`)
    for (const m of mismatches) {
      console.log(`  "${m.name}": ${m.currentRegion} → ${m.suggestedRegion} (${m.reason})`)
    }
  }

  // Show needs-research
  const research = results.filter((r) => r.classification === "needs-research")
  if (research.length > 0) {
    console.log(`\nNeeds web research (${research.length}):`)
    for (const r of research) {
      console.log(`  "${r.name}": ${r.reason}`)
    }
  }

  const outPath = resolve(__dirname, "../plans/tour-region-audit/crosscheck.json")
  writeFileSync(outPath, JSON.stringify(results, null, 2))
  console.log(`\nWritten to ${outPath}`)
}

main()
