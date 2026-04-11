/**
 * Pre-migration audit for the cruise/tour shape alignment refactor.
 *
 * READ-ONLY. This script never writes to Sanity. It runs BEFORE the migration
 * script and gates it — if either check fails, the migration must not run.
 *
 * Two checks:
 *
 *   Check A: duration string parseability
 *     - Reads every cruiseTranslation + tourTranslation doc
 *     - Attempts to parse `duration: string` against "N Days" or "N Days / M Nights" patterns
 *     - Cross-checks the parsed `days` against the parent doc's numeric field:
 *       - Tour: compares to parent's `durationDays`
 *       - Cruise: compares to derived `(durationNights ?? 0) + 1`
 *     - Flags unparseable AND mismatched strings
 *
 *   Check B: numeric field completeness
 *     - Counts cruise parent docs with null/undefined `durationNights`
 *     - Counts tour parent docs with null/undefined `durationDays`
 *     - ANY null value is a hard failure — the migration formula would silently
 *       label missing-data cruises as day trips, and missing-data tours can't
 *       be sorted/filtered
 *
 * Gate criteria (ALL must pass for the migration to proceed):
 *   - Check A: (unparseable + mismatched) / total <= 5%
 *   - Check B: zero null values in either field
 *
 * On failure, exits non-zero and writes the failing details to
 * scripts/output/duration-audit-{YYYYMMDD-HHMMSS}.json.
 *
 * Usage:
 *   pnpm exec tsx scripts/audit-duration-strings.ts
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Gate thresholds ---

const MAX_BAD_STRING_PERCENT = 5 // Check A ceiling

// --- Types ---

interface CruiseTranslationDoc {
  _id: string
  language: string
  duration?: string | null
  cruiseRef?: {
    _id: string
    internalName?: string
    durationNights?: number | null
  } | null
}

interface TourTranslationDoc {
  _id: string
  language: string
  duration?: string | null
  tourRef?: {
    _id: string
    internalName?: string
    durationDays?: number | null
  } | null
}

interface CruiseParentDoc {
  _id: string
  internalName?: string
  durationNights?: number | null
}

interface TourParentDoc {
  _id: string
  internalName?: string
  durationDays?: number | null
}

interface StringAuditEntry {
  docId: string
  docType: "cruiseTranslation" | "tourTranslation"
  language: string
  productName: string
  rawDuration: string | null
  parsed: { days: number; nights: number | null } | null
  expectedDays: number | null
  status: "ok" | "unparseable" | "mismatched" | "empty"
  note?: string
}

interface NumericGapEntry {
  docId: string
  docType: "cruise" | "tour"
  productName: string
  field: "durationNights" | "durationDays"
  value: number | null | undefined
}

interface AuditReport {
  runAt: string
  dataset: string
  checkA: {
    totalDocs: number
    ok: number
    empty: number
    unparseable: number
    mismatched: number
    badPercent: number
    threshold: number
    passed: boolean
    entries: StringAuditEntry[]
  }
  checkB: {
    cruisesWithNullNights: number
    toursWithNullDays: number
    passed: boolean
    entries: NumericGapEntry[]
  }
  overallPassed: boolean
}

// --- Duration string parser ---

/**
 * Parses a human-readable duration string like "2 Days / 1 Night" or "3 Days" or "5D4N"
 * into { days, nights }. Returns null if unparseable.
 *
 * Supported forms (case-insensitive, flexible spacing):
 *   - "2 Days / 1 Night" / "2 days/1 night"
 *   - "3 Days" / "3 day"
 *   - "5D4N" / "5d/4n"
 *   - "2 Days 1 Night"
 */
function parseDurationString(input: string): { days: number; nights: number | null } | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  // Pattern 1: "N Days / M Nights" (most common)
  const fullMatch = trimmed.match(/^(\d+)\s*days?\s*[/\s]*\s*(\d+)\s*nights?$/i)
  if (fullMatch) {
    return { days: Number(fullMatch[1]), nights: Number(fullMatch[2]) }
  }

  // Pattern 2: "N Days" only
  const daysOnly = trimmed.match(/^(\d+)\s*days?$/i)
  if (daysOnly) {
    return { days: Number(daysOnly[1]), nights: null }
  }

  // Pattern 3: compact "ND MN" or "NDMN"
  const compact = trimmed.match(/^(\d+)\s*d\s*[/\s]*\s*(\d+)\s*n$/i)
  if (compact) {
    return { days: Number(compact[1]), nights: Number(compact[2]) }
  }

  // Pattern 4: compact "ND" only
  const compactDays = trimmed.match(/^(\d+)\s*d$/i)
  if (compactDays) {
    return { days: Number(compactDays[1]), nights: null }
  }

  return null
}

// --- Env guards (only run as CLI) ---

const isCli = import.meta.url === `file://${process.argv[1]}`

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
  const apiVersion = "2024-01-01"
  const token = process.env.SANITY_API_TOKEN

  if (!projectId) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
    process.exit(1)
  }
  if (!token) {
    console.error("Missing SANITY_API_TOKEN in .env.local")
    process.exit(1)
  }

  const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })

  console.log(`\n[AUDIT] Running pre-migration audit against dataset "${dataset}"\n`)

  // --- Fetch all documents ---

  const [cruiseTranslations, tourTranslations, cruises, tours] = await Promise.all([
    client.fetch<CruiseTranslationDoc[]>(`
      *[_type == "cruiseTranslation" && !(_id in path("drafts.**"))] {
        _id,
        language,
        duration,
        "cruiseRef": cruise->{
          _id,
          internalName,
          durationNights
        }
      }
    `),
    client.fetch<TourTranslationDoc[]>(`
      *[_type == "tourTranslation" && !(_id in path("drafts.**"))] {
        _id,
        language,
        duration,
        "tourRef": tour->{
          _id,
          internalName,
          durationDays
        }
      }
    `),
    client.fetch<CruiseParentDoc[]>(`
      *[_type == "cruise" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        durationNights
      }
    `),
    client.fetch<TourParentDoc[]>(`
      *[_type == "tour" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        durationDays
      }
    `),
  ])

  console.log(`Fetched:`)
  console.log(`  - ${cruises.length} cruise parent docs`)
  console.log(`  - ${cruiseTranslations.length} cruiseTranslation docs`)
  console.log(`  - ${tours.length} tour parent docs`)
  console.log(`  - ${tourTranslations.length} tourTranslation docs`)
  console.log()

  // --- Check A: duration string parseability + cross-check ---

  const stringEntries: StringAuditEntry[] = []

  for (const doc of cruiseTranslations) {
    const raw = doc.duration
    const productName = doc.cruiseRef?.internalName ?? "(unknown)"

    if (raw == null || raw.trim() === "") {
      stringEntries.push({
        docId: doc._id,
        docType: "cruiseTranslation",
        language: doc.language,
        productName,
        rawDuration: raw ?? null,
        parsed: null,
        expectedDays: null,
        status: "empty",
        note: "No duration string set",
      })
      continue
    }

    const parsed = parseDurationString(raw)
    const expectedDays =
      doc.cruiseRef?.durationNights != null ? doc.cruiseRef.durationNights + 1 : null

    if (!parsed) {
      stringEntries.push({
        docId: doc._id,
        docType: "cruiseTranslation",
        language: doc.language,
        productName,
        rawDuration: raw,
        parsed: null,
        expectedDays,
        status: "unparseable",
      })
      continue
    }

    if (expectedDays != null && parsed.days !== expectedDays) {
      stringEntries.push({
        docId: doc._id,
        docType: "cruiseTranslation",
        language: doc.language,
        productName,
        rawDuration: raw,
        parsed,
        expectedDays,
        status: "mismatched",
        note: `Parsed days=${parsed.days}, expected=${expectedDays}`,
      })
      continue
    }

    stringEntries.push({
      docId: doc._id,
      docType: "cruiseTranslation",
      language: doc.language,
      productName,
      rawDuration: raw,
      parsed,
      expectedDays,
      status: "ok",
    })
  }

  for (const doc of tourTranslations) {
    const raw = doc.duration
    const productName = doc.tourRef?.internalName ?? "(unknown)"

    if (raw == null || raw.trim() === "") {
      stringEntries.push({
        docId: doc._id,
        docType: "tourTranslation",
        language: doc.language,
        productName,
        rawDuration: raw ?? null,
        parsed: null,
        expectedDays: null,
        status: "empty",
        note: "No duration string set",
      })
      continue
    }

    const parsed = parseDurationString(raw)
    const expectedDays = doc.tourRef?.durationDays ?? null

    if (!parsed) {
      stringEntries.push({
        docId: doc._id,
        docType: "tourTranslation",
        language: doc.language,
        productName,
        rawDuration: raw,
        parsed: null,
        expectedDays,
        status: "unparseable",
      })
      continue
    }

    if (expectedDays != null && parsed.days !== expectedDays) {
      stringEntries.push({
        docId: doc._id,
        docType: "tourTranslation",
        language: doc.language,
        productName,
        rawDuration: raw,
        parsed,
        expectedDays,
        status: "mismatched",
        note: `Parsed days=${parsed.days}, expected=${expectedDays}`,
      })
      continue
    }

    stringEntries.push({
      docId: doc._id,
      docType: "tourTranslation",
      language: doc.language,
      productName,
      rawDuration: raw,
      parsed,
      expectedDays,
      status: "ok",
    })
  }

  const totalStrings = stringEntries.length
  const okCount = stringEntries.filter((e) => e.status === "ok").length
  const emptyCount = stringEntries.filter((e) => e.status === "empty").length
  const unparseableCount = stringEntries.filter((e) => e.status === "unparseable").length
  const mismatchedCount = stringEntries.filter((e) => e.status === "mismatched").length
  const badCount = unparseableCount + mismatchedCount
  const badPercent = totalStrings > 0 ? (badCount / totalStrings) * 100 : 0
  const checkAPassed = badPercent <= MAX_BAD_STRING_PERCENT

  // --- Check B: numeric field completeness ---

  const numericEntries: NumericGapEntry[] = []

  for (const cruise of cruises) {
    if (cruise.durationNights == null) {
      numericEntries.push({
        docId: cruise._id,
        docType: "cruise",
        productName: cruise.internalName ?? "(unknown)",
        field: "durationNights",
        value: cruise.durationNights,
      })
    }
  }

  for (const tour of tours) {
    if (tour.durationDays == null) {
      numericEntries.push({
        docId: tour._id,
        docType: "tour",
        productName: tour.internalName ?? "(unknown)",
        field: "durationDays",
        value: tour.durationDays,
      })
    }
  }

  const cruisesWithNullNights = numericEntries.filter(
    (e) => e.docType === "cruise" && e.field === "durationNights",
  ).length
  const toursWithNullDays = numericEntries.filter(
    (e) => e.docType === "tour" && e.field === "durationDays",
  ).length
  const checkBPassed = numericEntries.length === 0

  const overallPassed = checkAPassed && checkBPassed

  // --- Build report ---

  const report: AuditReport = {
    runAt: new Date().toISOString(),
    dataset,
    checkA: {
      totalDocs: totalStrings,
      ok: okCount,
      empty: emptyCount,
      unparseable: unparseableCount,
      mismatched: mismatchedCount,
      badPercent: Number(badPercent.toFixed(2)),
      threshold: MAX_BAD_STRING_PERCENT,
      passed: checkAPassed,
      entries: stringEntries.filter((e) => e.status !== "ok"),
    },
    checkB: {
      cruisesWithNullNights,
      toursWithNullDays,
      passed: checkBPassed,
      entries: numericEntries,
    },
    overallPassed,
  }

  // --- Write JSON report ---

  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "-")
    .slice(0, 19)
  const LOG_PATH = resolve(OUT_DIR, `duration-audit-${timestamp}.json`)

  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(LOG_PATH, JSON.stringify(report, null, 2))

  // --- Stdout summary ---

  console.log("=== Check A: duration string parseability ===")
  console.log(`  Total translation docs scanned: ${totalStrings}`)
  console.log(`  ok:          ${okCount}`)
  console.log(`  empty:       ${emptyCount}`)
  console.log(`  unparseable: ${unparseableCount}`)
  console.log(`  mismatched:  ${mismatchedCount}`)
  console.log(`  bad %:       ${badPercent.toFixed(2)}% (threshold ${MAX_BAD_STRING_PERCENT}%)`)
  console.log(`  PASSED:      ${checkAPassed ? "YES" : "NO"}`)
  console.log()
  console.log("=== Check B: numeric field completeness ===")
  console.log(`  Cruise parent docs with null durationNights: ${cruisesWithNullNights}`)
  console.log(`  Tour parent docs with null durationDays:     ${toursWithNullDays}`)
  console.log(`  PASSED:                                       ${checkBPassed ? "YES" : "NO"}`)
  console.log()
  console.log(`Full report: ${LOG_PATH}`)
  console.log()

  if (!overallPassed) {
    console.error("❌ AUDIT FAILED — migration must not run.")
    console.error()
    if (!checkAPassed) {
      console.error(
        `  Check A: ${badCount}/${totalStrings} docs have unparseable or mismatched duration strings (${badPercent.toFixed(2)}% > ${MAX_BAD_STRING_PERCENT}%).`,
      )
      console.error(`  Fallback options: (a) fix the failing docs in Studio and re-run the audit,`)
      console.error(`  (b) pivot to Path C hybrid (keep duration:string as optional override).`)
    }
    if (!checkBPassed) {
      console.error(
        `  Check B: ${numericEntries.length} parent docs have null duration numeric fields.`,
      )
      console.error(`  Editorial backfill required. See the JSON report for the full doc list.`)
    }
    console.error()
    process.exit(1)
  }

  console.log("✅ AUDIT PASSED — migration may proceed.")
}

if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
