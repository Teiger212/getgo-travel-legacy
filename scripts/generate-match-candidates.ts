/**
 * Generate Match Candidates — Phase 5 Content Sourcing
 *
 * Matches scraped content against existing Sanity documents to produce
 * confidence-scored candidates for human review before import.
 *
 * Implements D-05 (confidence-scored matching) and D-06 (field-level merge control).
 *
 * Output:
 *   scripts/output/match-candidates.json — machine-readable candidates
 *   scripts/output/match-summary.txt     — human-readable review table
 *
 * Usage:
 *   pnpm exec tsx scripts/generate-match-candidates.ts
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Environment ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiToken = process.env.SANITY_API_TOKEN
const apiVersion = "2024-01-01"

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}

if (!apiToken) {
  console.error("Missing SANITY_API_TOKEN in .env.local")
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token: apiToken })

const outDir = resolve(process.cwd(), "scripts/output")
mkdirSync(outDir, { recursive: true })

// --- Similarity (Jaccard word similarity) ---

function similarity(a: string, b: string): number {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .trim()
  const wordsA = new Set(normalize(a).split(/\s+/).filter(Boolean))
  const wordsB = new Set(normalize(b).split(/\s+/).filter(Boolean))
  const intersection = [...wordsA].filter((w) => wordsB.has(w)).length
  const union = new Set([...wordsA, ...wordsB]).size
  return union === 0 ? 0 : intersection / union
}

// --- Threshold constants (D-05) ---

const HIGH_CONFIDENCE = 0.85
const LOW_CONFIDENCE = 0.4

// --- Types ---

interface FieldMergeRule {
  field: string
  strategy: "fill" | "overwrite" | "skip"
  hasExistingValue: boolean
  hasScrapedValue: boolean
}

interface MatchCandidate {
  scrapedSlug: string
  scrapedName: string
  sourceUrl: string
  source: "indochina" | "vietnamescape-tours" | "vietnamescape-cruises"
  action: "create" | "enrich" | "review"
  confidence: number
  matchedSanityId?: string
  matchedSanityName?: string
  mergeRules: FieldMergeRule[]
}

// biome-ignore lint/suspicious/noExplicitAny: Sanity data is untyped at query time
type SanityDoc = Record<string, any>

// --- Sanity queries ---

async function fetchSanityDocs(): Promise<{
  tours: SanityDoc[]
  cruises: SanityDoc[]
  tourTranslations: SanityDoc[]
  cruiseTranslations: SanityDoc[]
}> {
  console.log("Fetching existing Sanity documents...")

  const [tours, cruises, tourTranslations, cruiseTranslations] = await Promise.all([
    client.fetch<SanityDoc[]>(
      `*[_type == "tour"]{ _id, internalName, "slug": slug.current, region, price, durationDays }`,
    ),
    client.fetch<SanityDoc[]>(`*[_type == "cruise"]{ _id, internalName, "slug": slug.current }`),
    client.fetch<SanityDoc[]>(
      `*[_type == "tourTranslation" && language == "en"]{ _id, "tourId": tour->._id, "tourSlug": tour->.slug.current, name, description, highlights, includes, excludes }`,
    ),
    client.fetch<SanityDoc[]>(
      `*[_type == "cruiseTranslation" && language == "en"]{ _id, "cruiseId": cruise->._id, "cruiseSlug": cruise->.slug.current, name, description, inclusions, exclusions }`,
    ),
  ])

  console.log(`  Tours: ${tours.length}, Cruises: ${cruises.length}`)
  console.log(
    `  Tour translations (en): ${tourTranslations.length}, Cruise translations (en): ${cruiseTranslations.length}`,
  )

  return { tours, cruises, tourTranslations, cruiseTranslations }
}

// --- Load scraped files ---

function loadScrapedTours(filename: string): SanityDoc[] {
  const path = resolve(outDir, filename)
  try {
    const raw = readFileSync(path, "utf-8")
    const parsed = JSON.parse(raw)
    return parsed.tours ?? []
  } catch {
    console.warn(`  WARNING: Could not read ${filename} — skipping`)
    return []
  }
}

function loadScrapedCruises(filename: string): SanityDoc[] {
  const path = resolve(outDir, filename)
  try {
    const raw = readFileSync(path, "utf-8")
    const parsed = JSON.parse(raw)
    return parsed.cruises ?? []
  } catch {
    console.warn(`  WARNING: Could not read ${filename} — skipping`)
    return []
  }
}

// --- Name resolution (slug-based fallback when name is empty) ---

function humanizeName(slug: string): string {
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bHalong\b/g, "Ha Long")
    .replace(/\bhalong\b/g, "ha long")
}

function resolvedName(item: SanityDoc): string {
  return item.name && item.name.trim().length > 0 ? item.name : humanizeName(item.slug ?? "")
}

// --- Match scraped item against Sanity docs ---

function findBestMatch(
  scrapedName: string,
  scrapedSlug: string,
  sanityDocs: SanityDoc[],
  sanityTranslations: SanityDoc[],
  translationIdField: string,
): { doc: SanityDoc | null; score: number; matchedName: string } {
  let bestScore = 0
  let bestDoc: SanityDoc | null = null
  let bestMatchedName = ""

  for (const doc of sanityDocs) {
    // Candidates for matching: internal name, slug, and translation name(s)
    const candidates: string[] = [doc.internalName ?? "", doc.slug ?? ""].filter(Boolean)

    const translations = sanityTranslations.filter((t) => t[translationIdField] === doc._id)
    for (const tr of translations) {
      if (tr.name) candidates.push(tr.name)
    }

    const docHumanName = humanizeName(doc.slug ?? "")
    candidates.push(docHumanName)

    for (const candidate of candidates) {
      const score = Math.max(
        similarity(scrapedName, candidate),
        similarity(scrapedSlug, doc.slug ?? ""),
      )
      if (score > bestScore) {
        bestScore = score
        bestDoc = doc
        bestMatchedName = translations[0]?.name ?? doc.internalName ?? doc.slug ?? ""
      }
    }
  }

  return { doc: bestDoc, score: bestScore, matchedName: bestMatchedName }
}

// --- Generate merge rules (D-06) ---

function tourMergeRules(
  scraped: SanityDoc,
  existingTranslation: SanityDoc | null,
): FieldMergeRule[] {
  const fields = [
    { field: "description", type: "text" },
    { field: "highlights", type: "array" },
    { field: "includes", type: "array" },
    { field: "excludes", type: "array" },
    { field: "price", type: "numeric" },
    { field: "durationDays", type: "numeric" },
    { field: "rating", type: "numeric" },
    { field: "images", type: "media" },
  ]

  return fields.map(({ field }) => {
    const hasScraped = hasValue(scraped[field])
    const hasExisting = existingTranslation ? hasValue(existingTranslation[field]) : false
    return {
      field,
      strategy: "fill" as const,
      hasExistingValue: hasExisting,
      hasScrapedValue: hasScraped,
    }
  })
}

function cruiseMergeRules(
  scraped: SanityDoc,
  existingTranslation: SanityDoc | null,
): FieldMergeRule[] {
  const fields = [
    { field: "description", type: "text" },
    { field: "inclusions", type: "array" },
    { field: "exclusions", type: "array" },
    { field: "cabinTypes", type: "array" },
    { field: "images", type: "media" },
  ]

  return fields.map(({ field }) => {
    const hasScraped = hasValue(scraped[field])
    const hasExisting = existingTranslation ? hasValue(existingTranslation[field]) : false
    return {
      field,
      strategy: "fill" as const,
      hasExistingValue: hasExisting,
      hasScrapedValue: hasScraped,
    }
  })
}

function hasValue(val: unknown): boolean {
  if (val === null || val === undefined || val === "") return false
  if (Array.isArray(val)) return val.length > 0
  if (typeof val === "number") return !Number.isNaN(val) && val > 0
  return true
}

// --- Determine action from confidence ---

function actionFromScore(score: number): "create" | "enrich" | "review" {
  if (score >= HIGH_CONFIDENCE) return "enrich"
  if (score >= LOW_CONFIDENCE) return "review"
  return "create"
}

// --- Match tours ---

function matchTours(
  scrapedTours: SanityDoc[],
  source: "indochina" | "vietnamescape-tours",
  sanityTours: SanityDoc[],
  sanityTourTranslations: SanityDoc[],
): MatchCandidate[] {
  return scrapedTours.map((scraped) => {
    const scrapedName = resolvedName(scraped)
    const { doc, score, matchedName } = findBestMatch(
      scrapedName,
      scraped.slug ?? "",
      sanityTours,
      sanityTourTranslations,
      "tourId",
    )

    const action = actionFromScore(score)
    const matchedTranslation = doc
      ? (sanityTourTranslations.find((t) => t.tourId === doc._id) ?? null)
      : null

    return {
      scrapedSlug: scraped.slug ?? "",
      scrapedName,
      sourceUrl: scraped.sourceUrl ?? "",
      source,
      action,
      confidence: Math.round(score * 1000) / 1000,
      matchedSanityId: doc?._id,
      matchedSanityName: doc ? matchedName : undefined,
      mergeRules: action !== "create" ? tourMergeRules(scraped, matchedTranslation) : [],
    }
  })
}

// --- Match cruises ---

function matchCruises(
  scrapedCruises: SanityDoc[],
  sanityCruises: SanityDoc[],
  sanityCruiseTranslations: SanityDoc[],
): MatchCandidate[] {
  return scrapedCruises.map((scraped) => {
    const scrapedName = resolvedName(scraped)
    const { doc, score, matchedName } = findBestMatch(
      scrapedName,
      scraped.slug ?? "",
      sanityCruises,
      sanityCruiseTranslations,
      "cruiseId",
    )

    const action = actionFromScore(score)
    const matchedTranslation = doc
      ? (sanityCruiseTranslations.find((t) => t.cruiseId === doc._id) ?? null)
      : null

    return {
      scrapedSlug: scraped.slug ?? "",
      scrapedName,
      sourceUrl: scraped.sourceUrl ?? "",
      source: "vietnamescape-cruises" as const,
      action,
      confidence: Math.round(score * 1000) / 1000,
      matchedSanityId: doc?._id,
      matchedSanityName: doc ? matchedName : undefined,
      mergeRules: action !== "create" ? cruiseMergeRules(scraped, matchedTranslation) : [],
    }
  })
}

// --- Write match-summary.txt ---

function writeSummary(candidates: MatchCandidate[]): void {
  const autoMatch = candidates.filter((c) => c.action === "enrich")
  const flagged = candidates.filter((c) => c.action === "review")
  const newItems = candidates.filter((c) => c.action === "create")

  const lines: string[] = []
  lines.push("MATCH CANDIDATES SUMMARY")
  lines.push("========================")
  lines.push(`Generated: ${new Date().toISOString()}`)
  lines.push(`Total candidates: ${candidates.length}`)
  lines.push(`  Auto-match (enrich): ${autoMatch.length}`)
  lines.push(`  Flagged for review:  ${flagged.length}`)
  lines.push(`  New (create):        ${newItems.length}`)
  lines.push("")

  // Group by source
  const sources: Array<MatchCandidate["source"]> = [
    "indochina",
    "vietnamescape-tours",
    "vietnamescape-cruises",
  ]
  for (const source of sources) {
    const group = candidates.filter((c) => c.source === source)
    if (group.length === 0) continue
    lines.push(`--- ${source} (${group.length} items) ---`)
    lines.push("")
    lines.push(
      `${"SCRAPED SLUG".padEnd(50)} ${"ACTION".padEnd(8)} ${"CONF".padEnd(6)} MATCHED SANITY DOC`,
    )
    lines.push("-".repeat(110))
    for (const c of group) {
      const slug = c.scrapedSlug.substring(0, 49).padEnd(50)
      const action = c.action.padEnd(8)
      const conf = c.confidence.toFixed(3).padEnd(6)
      const matched = c.matchedSanityName
        ? `${c.matchedSanityName} (${c.matchedSanityId})`
        : "(no match)"
      lines.push(`${slug} ${action} ${conf} ${matched}`)
    }
    lines.push("")
  }

  if (flagged.length > 0) {
    lines.push("=== ITEMS REQUIRING REVIEW ===")
    lines.push("These items have confidence >= 0.40 but < 0.85.")
    lines.push("Edit match-candidates.json: change action to 'enrich' or 'create'.")
    lines.push("")
    for (const c of flagged) {
      lines.push(
        `  ${c.source}: ${c.scrapedSlug} (conf=${c.confidence}) -> ${c.matchedSanityName ?? "(no match)"}`,
      )
    }
    lines.push("")
  }

  writeFileSync(resolve(outDir, "match-summary.txt"), lines.join("\n"), "utf-8")
}

// --- Main ---

async function main() {
  console.log("Generating match candidates...")
  console.log(`Output directory: ${outDir}`)

  // Step 1: Fetch Sanity docs
  const { tours, cruises, tourTranslations, cruiseTranslations } = await fetchSanityDocs()

  // Step 2: Load scraped files
  console.log("\nLoading scraped files...")
  const indochinaTours = loadScrapedTours("scraped-indochina.json")
  const vietnamEscapeTours = loadScrapedTours("scraped-vietnamescape-tours.json")
  const vietnamEscapeCruises = loadScrapedCruises("scraped-vietnamescape-cruises.json")

  console.log(`  indochina tours: ${indochinaTours.length}`)
  console.log(`  vietnamescape tours: ${vietnamEscapeTours.length}`)
  console.log(`  vietnamescape cruises: ${vietnamEscapeCruises.length}`)

  // Step 3: Match scraped items against Sanity docs
  console.log("\nMatching scraped items against Sanity documents...")

  const indochinaCandidates = matchTours(indochinaTours, "indochina", tours, tourTranslations)
  const vietnamEscapeTourCandidates = matchTours(
    vietnamEscapeTours,
    "vietnamescape-tours",
    tours,
    tourTranslations,
  )
  const vietnamEscapeCruiseCandidates = matchCruises(
    vietnamEscapeCruises,
    cruises,
    cruiseTranslations,
  )

  const allCandidates: MatchCandidate[] = [
    ...indochinaCandidates,
    ...vietnamEscapeTourCandidates,
    ...vietnamEscapeCruiseCandidates,
  ]

  // Step 4: Write output
  console.log("\nWriting output...")

  writeFileSync(
    resolve(outDir, "match-candidates.json"),
    JSON.stringify(allCandidates, null, 2),
    "utf-8",
  )
  console.log(
    `  Written: scripts/output/match-candidates.json (${allCandidates.length} candidates)`,
  )

  writeSummary(allCandidates)
  console.log("  Written: scripts/output/match-summary.txt")

  // Step 5: Console summary
  const autoMatch = allCandidates.filter((c) => c.action === "enrich")
  const flagged = allCandidates.filter((c) => c.action === "review")
  const newItems = allCandidates.filter((c) => c.action === "create")

  console.log("\n--- Match Candidate Summary ---")
  console.log(`Total:              ${allCandidates.length}`)
  console.log(`Auto-match (enrich): ${autoMatch.length}`)
  console.log(`Flagged for review:  ${flagged.length}`)
  console.log(`New (create):        ${newItems.length}`)

  if (flagged.length > 0) {
    console.log(`\nWARNING: ${flagged.length} item(s) require human review.`)
    console.log(
      "Edit scripts/output/match-candidates.json to resolve 'review' items before proceeding.",
    )
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
