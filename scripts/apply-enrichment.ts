/**
 * Apply Enrichment — Overwrite CMS fields with extracted source content.
 *
 * Reads a source-compare report and writes extracted values to the
 * corresponding Sanity translation (and parent) documents. Mode:
 * **overwrite-when-source-differs** — if the source produced a non-empty
 * value and it differs from CMS, source wins. Source nulls / empties never
 * overwrite (we only write when the extractor actually found something).
 *
 * Safety:
 *   - Dry-run by default; --confirm to write
 *   - Per-doc transactions (atomic per doc)
 *   - --dataset staging by default; production requires --allow-production
 *   - Logs every action to scripts/output/enrichment-{ts}.json
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/apply-enrichment.ts --report scripts/output/source-compare-*.json --dataset staging
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/apply-enrichment.ts --report ... --field fullDescription
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/apply-enrichment.ts --report ... --dataset staging --confirm
 */

import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI ---

const args = process.argv.slice(2)
const arg = (name: string, fallback?: string): string | undefined => {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : fallback
}

const reportPath = arg("--report")
if (!reportPath) {
  console.error("Missing --report <source-compare JSON path>")
  process.exit(1)
}

const fieldFilter = arg("--field") // Only enrich this field
const typeFilter = arg("--type") as "cruise" | "tour" | undefined
const slugFilter = arg("--slug")
const minMissing = Number.parseInt(arg("--min-missing", "0") ?? "0")
const docLimit = arg("--limit") ? Number.parseInt(arg("--limit")!) : undefined
const dryRun = !args.includes("--confirm")
const verbose = args.includes("--verbose")
const datasetArg = arg("--dataset")

// --- Env / client ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = datasetArg || process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const token = process.env.SANITY_API_TOKEN

if (dataset === "production" && !args.includes("--allow-production")) {
  console.error(
    "Refusing to write to production dataset. Pass --allow-production explicitly to override.",
  )
  process.exit(1)
}

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID")
  process.exit(1)
}
if (!token && !dryRun) {
  console.error("Missing SANITY_API_TOKEN (required for --confirm)")
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
})

// --- Output ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
mkdirSync(OUT_DIR, { recursive: true })
const ts = new Date().toISOString().replace(/[:.]/g, "-")
const LOG_PATH = resolve(OUT_DIR, `enrichment-${ts}.json`)

// --- Types ---

interface ArrayDiff {
  missingFromCms: string[]
  cmsOnlyNeedsReview: string[]
  matched: Array<{ source: string; cms: string; similarity: number }>
  overallSimilarity: number
}

interface ScalarDiff {
  source: string | number | null
  cms: string | number | null
  match: boolean
}

interface RichDiff {
  source: unknown
  cmsHasValue: boolean
}

type FieldDiff = ArrayDiff | ScalarDiff | RichDiff | null

interface CompareResult {
  slug: string
  productType: "cruise" | "tour"
  sourceUrl: string
  source: string
  fetchStatus: string
  extractionStatus: string
  fields: Record<string, FieldDiff>
  summary: {
    totalMissing: number
    totalNeedsReview: number
    totalMatched: number
    fieldsCompared: number
    fieldsSkipped: number
  }
  error?: string
}

interface CompareReport {
  metadata: Record<string, unknown>
  results: CompareResult[]
}

interface ExtractedActivity {
  time: string
  activity: string
}

interface ExtractedDay {
  dayNumber: number
  title: string
  description: string | null
  meals: string | null
  accommodation: string | null
  activities: ExtractedActivity[] | null
}

interface ExtractedCabin {
  name: string
  description: string
  amenities: string[]
  priceUsd: number | null
}

// --- Type guards ---

function isArrayDiff(d: FieldDiff): d is ArrayDiff {
  return d !== null && typeof d === "object" && "missingFromCms" in d
}

function isScalarDiff(d: FieldDiff): d is ScalarDiff {
  return d !== null && typeof d === "object" && "match" in d
}

function isRichDiff(d: FieldDiff): d is RichDiff {
  return d !== null && typeof d === "object" && "cmsHasValue" in d
}

// --- Helpers ---

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
}

/**
 * Convert plain-text markdown (paragraphs separated by blank lines) into
 * minimal Portable Text blocks. We intentionally don't parse headings or
 * lists — the extractor is instructed to emit prose paragraphs only.
 */
function markdownToPortableText(md: string): Array<Record<string, unknown>> {
  const paragraphs = md
    .split(/\n{2,}/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0)

  return paragraphs.map((text, i) => ({
    _type: "block",
    _key: `intro-${i}`,
    style: "normal",
    markDefs: [],
    children: [{ _type: "span", _key: `span-${i}`, text, marks: [] }],
  }))
}

function mapActivities(activities: ExtractedActivity[] | null): Record<string, unknown>[] {
  if (!activities) return []
  return activities.map((a, i) => ({
    _type: "activity",
    _key: `activity-${i}`,
    time: a.time,
    activity: a.activity,
  }))
}

// Cruise schema has no dayNumber/meals/accommodation at the day level. The UI
// renders activities[]; description is unused on cruise days. Extractor emits
// description: null for cruises so we leave it off.
function mapCruiseDay(d: ExtractedDay): Record<string, unknown> {
  return {
    _type: "day",
    _key: `day-${d.dayNumber}`,
    title: d.title,
    activities: mapActivities(d.activities),
  }
}

function mapTourDay(d: ExtractedDay): Record<string, unknown> {
  return {
    _type: "day",
    _key: `day-${d.dayNumber}`,
    dayNumber: d.dayNumber,
    title: d.title,
    description: d.description,
    meals: d.meals,
    accommodation: d.accommodation,
    activities: mapActivities(d.activities),
  }
}

function mapCabin(c: ExtractedCabin): Record<string, unknown> {
  const slug = slugify(c.name)
  return {
    _type: "cabin",
    _key: `cabin-${slug}`,
    name: c.name,
    slug: { _type: "slug", current: slug },
    description: c.description,
    amenities: c.amenities ?? [],
    price: c.priceUsd ?? undefined,
  }
}

// --- CMS doc lookup ---

// biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity doc
type SanityDoc = Record<string, any>

const ARRAY_FIELDS = ["includes", "excludes", "highlights"] as const

async function findTranslationDoc(
  slug: string,
  type: "cruise" | "tour",
): Promise<{ _id: string; doc: SanityDoc; parentId: string } | null> {
  const parentType = type === "cruise" ? "cruise" : "tour"
  const translationType = type === "cruise" ? "cruiseTranslation" : "tourTranslation"

  const results = await client.fetch<SanityDoc[]>(
    `*[_type == "${translationType}" && language == "en" && !(_id in path("drafts.**")) && ${parentType}->slug.current == $slug]{
      _id,
      "parentId": ${parentType}->_id,
      "parentDurationDays": ${parentType}->durationDays,
      "parentDurationNights": ${parentType}->durationNights,
      name,
      description,
      "hasFullDescription": defined(fullDescription) && length(fullDescription) > 0,
      includes,
      excludes,
      highlights,
      itinerary[]{ _key, title, description },
      ${type === "cruise" ? "cabinTypes[]{ _key, name, slug }" : '"cabinTypes": null'}
    }`,
    { slug },
  )

  if (!results || results.length === 0) return null
  const r = results[0]
  return { _id: r._id as string, doc: r, parentId: r.parentId as string }
}

// --- Main ---

interface EnrichmentOutcome {
  slug: string
  productType: string
  docId: string | null
  fieldsEnriched: Array<{
    field: string
    itemsAdded: number
    items: string[]
    existingCount: number
  }>
  skipped: string | null
}

async function main() {
  console.log("=== Apply Enrichment ===")
  console.log(`Dataset: ${dataset}`)
  console.log(`Mode: ${dryRun ? "DRY-RUN" : "WRITE"}`)
  console.log(`Report: ${reportPath}`)
  if (fieldFilter) console.log(`Field: ${fieldFilter}`)
  if (typeFilter) console.log(`Type: ${typeFilter}`)
  if (slugFilter) console.log(`Slug: ${slugFilter}`)
  console.log(`Min missing: ${minMissing}`)
  console.log()

  const report = JSON.parse(readFileSync(reportPath as string, "utf-8")) as CompareReport

  // Filter candidates
  let candidates = report.results.filter(
    (r) => r.extractionStatus === "ok" && !r.error && r.summary.totalMissing >= minMissing,
  )
  if (typeFilter) candidates = candidates.filter((r) => r.productType === typeFilter)
  if (slugFilter) candidates = candidates.filter((r) => r.slug === slugFilter)
  if (docLimit) candidates = candidates.slice(0, docLimit)

  console.log(`Candidates: ${candidates.length} products with ≥${minMissing} missing items\n`)

  const outcomes: EnrichmentOutcome[] = []
  let totalItemsAdded = 0
  let totalDocsEnriched = 0
  let totalSkipped = 0

  for (let i = 0; i < candidates.length; i++) {
    const result = candidates[i]

    // Find CMS doc
    const found = await findTranslationDoc(result.slug, result.productType)
    if (!found) {
      outcomes.push({
        slug: result.slug,
        productType: result.productType,
        docId: null,
        fieldsEnriched: [],
        skipped: "no_cms_doc",
      })
      totalSkipped++
      if (verbose) console.log(`  skip ${result.slug}: no CMS doc`)
      continue
    }

    const { _id: docId, doc, parentId } = found
    const tx = client.transaction()
    let docItemsAdded = 0
    const fieldsEnriched: EnrichmentOutcome["fieldsEnriched"] = []

    // Mode: overwrite-when-source-differs.
    // Rule: if the source produced a non-empty value AND it differs from CMS,
    // source wins. Source nulls / empties never overwrite — we only ever write
    // a value when the extractor actually found one.

    // --- String-array fields (replace whole array when source differs) ---

    for (const field of ARRAY_FIELDS) {
      if (fieldFilter && field !== fieldFilter) continue

      const diff = result.fields[field]
      if (!isArrayDiff(diff)) continue

      const existing = (doc[field] as string[] | null) ?? []
      // Reconstruct the source array from the diff (matched + missingFromCms).
      const sourceArr = [...diff.matched.map((m) => m.source), ...diff.missingFromCms]
      if (sourceArr.length === 0) continue

      const equal =
        existing.length === sourceArr.length && existing.every((v, idx) => v === sourceArr[idx])
      if (equal) continue

      tx.patch(docId, (p) => p.set({ [field]: sourceArr }))

      fieldsEnriched.push({
        field,
        itemsAdded: sourceArr.length,
        items: sourceArr,
        existingCount: existing.length,
      })
      docItemsAdded += sourceArr.length
    }

    // --- Scalars on translation doc (name, description) — overwrite when differs ---

    for (const field of ["name", "description"] as const) {
      if (fieldFilter && field !== fieldFilter) continue

      const diff = result.fields[field]
      if (!isScalarDiff(diff)) continue
      if (typeof diff.source !== "string" || diff.source.trim() === "") continue
      if (diff.match) continue // source ≈ cms (fuzzy match) — no write

      tx.patch(docId, (p) => p.set({ [field]: diff.source }))
      fieldsEnriched.push({
        field,
        itemsAdded: 1,
        items: [diff.source as string],
        existingCount: typeof doc[field] === "string" ? 1 : 0,
      })
      docItemsAdded += 1
    }

    // --- Scalars on parent doc (durationDays, durationNights) — overwrite when differs ---

    for (const field of ["durationDays", "durationNights"] as const) {
      if (fieldFilter && field !== fieldFilter) continue

      const diff = result.fields[field]
      if (!isScalarDiff(diff)) continue
      if (typeof diff.source !== "number") continue
      if (diff.match) continue // source === cms

      tx.patch(parentId, (p) => p.set({ [field]: diff.source }))
      fieldsEnriched.push({
        field,
        itemsAdded: 1,
        items: [String(diff.source)],
        existingCount: typeof diff.cms === "number" ? 1 : 0,
      })
      docItemsAdded += 1
    }

    // --- fullDescription: write Portable Text (overwrite if any) ---

    {
      const diff = result.fields.fullDescription
      const passesFilter = !fieldFilter || fieldFilter === "fullDescription"
      if (
        passesFilter &&
        isRichDiff(diff) &&
        typeof diff.source === "string" &&
        diff.source.trim() !== ""
      ) {
        const blocks = markdownToPortableText(diff.source)
        if (blocks.length > 0) {
          tx.patch(docId, (p) => p.set({ fullDescription: blocks }))
          fieldsEnriched.push({
            field: "fullDescription",
            itemsAdded: blocks.length,
            items: [`${blocks.length} paragraph(s)`],
            existingCount: diff.cmsHasValue ? 1 : 0,
          })
          docItemsAdded += 1
        }
      }
    }

    // --- itinerary: replace whole array when source has days ---

    {
      const diff = result.fields.itinerary
      const passesFilter = !fieldFilter || fieldFilter === "itinerary"
      if (passesFilter && isRichDiff(diff) && Array.isArray(diff.source)) {
        const sourceDays = diff.source as ExtractedDay[]
        const existing =
          (doc.itinerary as Array<{
            _key?: string
            title?: string | null
            description?: string | null
          }> | null) ?? []

        if (sourceDays.length > 0) {
          const mapped = sourceDays.map((d) =>
            result.productType === "cruise" ? mapCruiseDay(d) : mapTourDay(d),
          )
          tx.patch(docId, (p) => p.set({ itinerary: mapped }))
          fieldsEnriched.push({
            field: "itinerary",
            itemsAdded: mapped.length,
            items: sourceDays.map((d) => `Day ${d.dayNumber}: ${d.title}`),
            existingCount: existing.length,
          })
          docItemsAdded += mapped.length
        }
      }
    }

    // --- cabinTypes (cruises only): replace whole array when source has cabins ---

    if (result.productType === "cruise") {
      const diff = result.fields.cabinTypes
      const passesFilter = !fieldFilter || fieldFilter === "cabinTypes"
      if (passesFilter && isRichDiff(diff) && Array.isArray(diff.source)) {
        const sourceCabins = diff.source as ExtractedCabin[]
        const existing =
          (doc.cabinTypes as Array<{
            _key?: string
            name?: string | null
            slug?: { current?: string } | null
          }> | null) ?? []

        if (sourceCabins.length > 0) {
          const mapped = sourceCabins.map(mapCabin)
          tx.patch(docId, (p) => p.set({ cabinTypes: mapped }))
          fieldsEnriched.push({
            field: "cabinTypes",
            itemsAdded: mapped.length,
            items: sourceCabins.map((c) => c.name),
            existingCount: existing.length,
          })
          docItemsAdded += mapped.length
        }
      }
    }

    if (docItemsAdded > 0) {
      if (!dryRun) {
        try {
          await tx.commit()
        } catch (e) {
          outcomes.push({
            slug: result.slug,
            productType: result.productType,
            docId,
            fieldsEnriched,
            skipped: `commit_error: ${e instanceof Error ? e.message : String(e)}`,
          })
          continue
        }
      }

      totalItemsAdded += docItemsAdded
      totalDocsEnriched++
      outcomes.push({
        slug: result.slug,
        productType: result.productType,
        docId,
        fieldsEnriched,
        skipped: null,
      })

      if (verbose) {
        const summary = fieldsEnriched.map((f) => `${f.field}+${f.itemsAdded}`).join(", ")
        console.log(`  ${dryRun ? "would" : "✓"} ${result.slug}: ${summary}`)
      } else {
        process.stdout.write(dryRun ? "+" : "✓")
        if ((i + 1) % 60 === 0) process.stdout.write("\n")
      }
    } else {
      totalSkipped++
      outcomes.push({
        slug: result.slug,
        productType: result.productType,
        docId,
        fieldsEnriched: [],
        skipped: "nothing_to_add",
      })
      if (!verbose) process.stdout.write(".")
    }
  }

  if (!verbose) console.log()

  // --- Summary ---
  console.log("\n=== Summary ===\n")
  console.log(`Products processed: ${candidates.length}`)
  console.log(`Products enriched: ${totalDocsEnriched}`)
  console.log(`Products skipped: ${totalSkipped}`)
  console.log(`Total items ${dryRun ? "would be added" : "added"}: ${totalItemsAdded}`)

  // Per-field breakdown
  const byField: Record<string, number> = {}
  for (const o of outcomes) {
    for (const f of o.fieldsEnriched) {
      byField[f.field] = (byField[f.field] || 0) + f.itemsAdded
    }
  }
  if (Object.keys(byField).length > 0) {
    console.log("\nBy field:")
    for (const [field, count] of Object.entries(byField).sort((a, b) => b[1] - a[1])) {
      console.log(`  ${field}: +${count} items`)
    }
  }

  // --- Write log ---
  const log = {
    summary: {
      timestamp: new Date().toISOString(),
      dryRun,
      dataset,
      reportPath,
      fieldFilter: fieldFilter ?? null,
      typeFilter: typeFilter ?? null,
      candidatesProcessed: candidates.length,
      docsEnriched: totalDocsEnriched,
      docsSkipped: totalSkipped,
      totalItemsAdded,
      byField,
    },
    outcomes,
  }

  writeFileSync(LOG_PATH, JSON.stringify(log, null, 2))
  console.log(`\nLog: ${LOG_PATH}`)
  if (dryRun) console.log(`\nRe-run with --confirm to write to ${dataset}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
