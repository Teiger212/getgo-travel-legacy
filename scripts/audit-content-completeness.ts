/**
 * Content Completeness Audit
 *
 * Read-only diagnostic: queries Sanity for all cruise and tour documents,
 * checks field completeness, outputs CSV report + stdout summary.
 *
 * Usage:
 *   pnpm exec tsx scripts/audit-content-completeness.ts
 *   pnpm exec tsx scripts/audit-content-completeness.ts --dry-run
 *   pnpm exec tsx scripts/audit-content-completeness.ts --dataset production
 *   pnpm exec tsx scripts/audit-content-completeness.ts --type cruise
 *   pnpm exec tsx scripts/audit-content-completeness.ts --type tour
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI args ---

const args = process.argv.slice(2)
const dryRun = args.includes("--dry-run")
const datasetIdx = args.indexOf("--dataset")
const dataset = datasetIdx >= 0 ? args[datasetIdx + 1] : "staging"
const typeIdx = args.indexOf("--type")
const typeFilter = typeIdx >= 0 ? args[typeIdx + 1] : undefined

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const CSV_PATH = resolve(OUT_DIR, "completeness-report.csv")
mkdirSync(OUT_DIR, { recursive: true })

// --- Sanity client ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const apiToken = process.env.SANITY_API_TOKEN

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token: apiToken,
  useCdn: true,
})

// --- Types ---

// biome-ignore lint/suspicious/noExplicitAny: Sanity query returns dynamic structure
type Doc = Record<string, any>

interface FieldCheck {
  name: string
  present: boolean
}

interface AuditRow {
  type: string
  slug: string
  name: string
  source: string
  checks: FieldCheck[]
  completenessPercent: number
  missingFields: string[]
}

// --- Source detection ---

function detectSource(id: string): string {
  if (id.includes("vietnamescape")) return "vietnamescape"
  if (id.includes("indochina")) return "indochina"
  if (id.startsWith("imported-")) return "imported"
  return "manual"
}

// --- Field check helpers ---

function has(val: unknown): boolean {
  if (val == null) return false
  if (typeof val === "string") return val.trim().length > 0
  if (Array.isArray(val)) return val.length > 0
  if (typeof val === "number") return true
  if (typeof val === "boolean") return true
  if (typeof val === "object") return Object.keys(val).length > 0
  return false
}

function arrayCountWith(arr: Doc[] | null | undefined, field: string): number {
  if (!Array.isArray(arr)) return 0
  return arr.filter((item) => has(item?.[field])).length
}

// --- Cruise audit ---

function auditCruise(cruise: Doc): AuditRow {
  const t = cruise.translation || {}
  const cabins = Array.isArray(t.cabinTypes) ? t.cabinTypes : []
  const cabinCount = cabins.length

  const checks: FieldCheck[] = [
    // Parent fields
    { name: "location", present: has(cruise.location) },
    { name: "launchYear", present: has(cruise.launchYear) },
    { name: "cabinCount", present: has(cruise.cabinCount) },
    { name: "durationNights", present: has(cruise.durationNights) },
    { name: "rating", present: has(cruise.rating) },
    { name: "reviewCount", present: has(cruise.reviewCount) },
    { name: "price", present: has(cruise.price) },
    { name: "mainImage", present: has(cruise.mainImage?.asset) },
    // Gallery: skipped for now — will be populated by plan 05-06
    // { name: "gallery", present: has(cruise.gallery) },
    // Translation fields
    { name: "trans.name", present: has(t.name) },
    { name: "trans.description", present: has(t.description) },
    { name: "trans.duration", present: has(t.duration) },
    { name: "trans.highlights", present: has(t.highlights) },
    { name: "trans.fullDescription", present: has(t.fullDescription) },
    { name: "trans.itinerary", present: has(t.itinerary) },
    { name: "trans.includes", present: has(t.includes) },
    { name: "trans.excludes", present: has(t.excludes) },
    { name: "trans.bestFor", present: has(t.bestFor) },
    // Cabin aggregate checks
    { name: "cabinTypes", present: cabinCount > 0 },
    { name: "cabins_with_bedType", present: cabinCount > 0 && arrayCountWith(cabins, "bedType") > 0 },
    { name: "cabins_with_viewType", present: cabinCount > 0 && arrayCountWith(cabins, "viewType") > 0 },
    { name: "cabins_with_image", present: cabinCount > 0 && arrayCountWith(cabins, "image") > 0 },
  ]

  const presentCount = checks.filter((c) => c.present).length
  const completenessPercent = Math.round((presentCount / checks.length) * 1000) / 10

  return {
    type: "cruise",
    slug: cruise.slug || "",
    name: t.name || cruise.internalName || "",
    source: detectSource(cruise._id),
    checks,
    completenessPercent,
    missingFields: checks.filter((c) => !c.present).map((c) => c.name),
  }
}

// --- Tour audit ---

function auditTour(tour: Doc): AuditRow {
  const t = tour.translation || {}

  const checks: FieldCheck[] = [
    // Parent fields
    { name: "durationDays", present: has(tour.durationDays) },
    { name: "price", present: has(tour.price) },
    { name: "rating", present: has(tour.rating) },
    { name: "reviewCount", present: has(tour.reviewCount) },
    { name: "regions", present: has(tour.regions) },
    { name: "tourType", present: has(tour.tourType) },
    { name: "groupSize", present: has(tour.groupSize) },
    { name: "mainImage", present: has(tour.mainImage?.asset) },
    // Gallery: skipped for now — will be populated by plan 05-06
    // { name: "gallery", present: has(tour.gallery) },
    // Translation fields
    { name: "trans.name", present: has(t.name) },
    { name: "trans.description", present: has(t.description) },
    { name: "trans.duration", present: has(t.duration) },
    { name: "trans.highlights", present: has(t.highlights) },
    { name: "trans.fullDescription", present: has(t.fullDescription) },
    { name: "trans.itinerary", present: has(t.itinerary) },
    { name: "trans.includes", present: has(t.includes) },
    { name: "trans.bestFor", present: has(t.bestFor) },
  ]

  const presentCount = checks.filter((c) => c.present).length
  const completenessPercent = Math.round((presentCount / checks.length) * 1000) / 10

  return {
    type: "tour",
    slug: tour.slug || "",
    name: t.name || tour.internalName || "",
    source: detectSource(tour._id),
    checks,
    completenessPercent,
    missingFields: checks.filter((c) => !c.present).map((c) => c.name),
  }
}

// --- CSV generation ---

function generateCsv(rows: AuditRow[]): string {
  // Collect all unique check names across all rows
  const allCheckNames = new Set<string>()
  for (const row of rows) {
    for (const check of row.checks) allCheckNames.add(check.name)
  }
  const checkColumns = Array.from(allCheckNames)

  const header = ["type", "slug", "name", "source", ...checkColumns.map((c) => `has_${c}`), "completeness_pct", "missing_fields"]

  const csvRows = rows.map((row) => {
    const checkMap = new Map(row.checks.map((c) => [c.name, c.present]))
    const checkValues = checkColumns.map((col) => {
      const val = checkMap.get(col)
      return val === undefined ? "" : val ? "1" : "0"
    })
    return [
      row.type,
      row.slug,
      `"${row.name.replace(/"/g, '""')}"`,
      row.source,
      ...checkValues,
      row.completenessPercent.toFixed(1),
      `"${row.missingFields.join(";")}"`,
    ]
  })

  return [header.join(","), ...csvRows.map((r) => r.join(","))].join("\n")
}

// --- Main ---

async function main() {
  console.log(`=== Content Completeness Audit ===`)
  console.log(`Dataset: ${dataset}`)
  console.log(`Date: ${new Date().toISOString().slice(0, 10)}`)
  if (typeFilter) console.log(`Filter: ${typeFilter} only`)
  console.log()

  const allRows: AuditRow[] = []

  // --- Cruises ---
  if (!typeFilter || typeFilter === "cruise") {
    const cruises: Doc[] = await client.fetch(
      `*[_type == "cruise" && !(_id in path("drafts.**"))] | order(internalName asc) {
        _id, "slug": slug.current, internalName,
        location, launchYear, cabinCount, durationNights, rating, reviewCount, price,
        mainImage, gallery,
        "translation": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] {
          name, description, duration, highlights, fullDescription, itinerary,
          includes, excludes, bestFor,
          cabinTypes[]{ name, bedType, viewType, hasBalcony, maxOccupancy, image, description, size, price, amenities }
        }
      }`,
    )

    if (dryRun) {
      console.log(`CRUISES: ${cruises.length} documents found`)
    } else {
      const cruiseRows = cruises.map(auditCruise)
      allRows.push(...cruiseRows)

      // Summary
      const bySource = new Map<string, number>()
      for (const r of cruiseRows) bySource.set(r.source, (bySource.get(r.source) || 0) + 1)

      const avg = cruiseRows.length > 0
        ? (cruiseRows.reduce((s, r) => s + r.completenessPercent, 0) / cruiseRows.length).toFixed(1)
        : "0.0"

      const countWith = (field: string) => cruiseRows.filter((r) => r.checks.find((c) => c.name === field)?.present).length

      console.log("CRUISES")
      console.log(`  Total: ${cruiseRows.length} (${Array.from(bySource.entries()).map(([k, v]) => `${k}: ${v}`).join(", ")})`)
      console.log(`  Avg completeness: ${avg}%`)
      console.log(`  With rating: ${countWith("rating")}/${cruiseRows.length}`)
      console.log(`  With launchYear: ${countWith("launchYear")}/${cruiseRows.length}`)
      console.log(`  With cabinCount: ${countWith("cabinCount")}/${cruiseRows.length}`)
      console.log(`  With mainImage: ${countWith("mainImage")}/${cruiseRows.length}`)
      console.log(`  With cabinTypes: ${countWith("cabinTypes")}/${cruiseRows.length}`)

      const cabinRows = cruiseRows.filter((r) => r.checks.find((c) => c.name === "cabinTypes")?.present)
      if (cabinRows.length > 0) {
        const pct = (field: string) => {
          const total = cabinRows.length
          const withField = cabinRows.filter((r) => r.checks.find((c) => c.name === field)?.present).length
          return `${Math.round((withField / total) * 100)}%`
        }
        console.log(`  Cabin fields: bedType ${pct("cabins_with_bedType")}, viewType ${pct("cabins_with_viewType")}, image ${pct("cabins_with_image")}`)
      }
      console.log()
    }
  }

  // --- Tours ---
  if (!typeFilter || typeFilter === "tour") {
    const tours: Doc[] = await client.fetch(
      `*[_type == "tour" && !(_id in path("drafts.**"))] | order(internalName asc) {
        _id, "slug": slug.current, internalName,
        durationDays, price, rating, reviewCount, regions, countries, tourType, groupSize,
        mainImage, gallery,
        "translation": *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] {
          name, description, duration, highlights, fullDescription, itinerary,
          includes, excludes, bestFor
        }
      }`,
    )

    if (dryRun) {
      console.log(`TOURS: ${tours.length} documents found`)
    } else {
      const tourRows = tours.map(auditTour)
      allRows.push(...tourRows)

      const avg = tourRows.length > 0
        ? (tourRows.reduce((s, r) => s + r.completenessPercent, 0) / tourRows.length).toFixed(1)
        : "0.0"

      const countWith = (field: string) => tourRows.filter((r) => r.checks.find((c) => c.name === field)?.present).length

      console.log("TOURS")
      console.log(`  Total: ${tourRows.length}`)
      console.log(`  Avg completeness: ${avg}%`)
      console.log(`  With rating: ${countWith("rating")}/${tourRows.length}`)
      console.log(`  With price: ${countWith("price")}/${tourRows.length}`)
      console.log(`  With mainImage: ${countWith("mainImage")}/${tourRows.length}`)
      console.log(`  With regions: ${countWith("regions")}/${tourRows.length}`)
      console.log(`  With highlights: ${countWith("trans.highlights")}/${tourRows.length}`)
      console.log(`  With itinerary: ${countWith("trans.itinerary")}/${tourRows.length}`)
      console.log(`  With includes: ${countWith("trans.includes")}/${tourRows.length}`)
      console.log()
    }
  }

  if (dryRun) {
    console.log("\n--- DRY RUN (no CSV generated) ---")
    return
  }

  // --- Write CSV ---
  const csv = generateCsv(allRows)
  writeFileSync(CSV_PATH, csv)
  console.log(`Output: ${CSV_PATH}`)
  console.log(`Total rows: ${allRows.length}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
