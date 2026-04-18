/**
 * Apply Enrichment — Append missing content from source extraction to CMS
 *
 * Reads a source-compare report and appends `missingFromCms` items to
 * the corresponding Sanity translation documents. Does NOT replace or
 * remove existing content — only adds.
 *
 * Safety:
 *   - Dry-run by default; --confirm to write
 *   - Per-doc transactions (atomic per doc)
 *   - Only appends to staging dataset by default
 *   - Skips fields where source returned null
 *   - Logs every action to scripts/output/enrichment-{ts}.json
 *
 * Usage:
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/apply-enrichment.ts --report scripts/output/source-compare-*.json
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/apply-enrichment.ts --report ... --field includes --min-missing 3
 *   pnpm exec dotenvx run -f .env.development -- pnpm exec tsx scripts/apply-enrichment.ts --report ... --confirm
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
const minMissing = Number.parseInt(arg("--min-missing", "1") ?? "1")
const docLimit = arg("--limit") ? Number.parseInt(arg("--limit")!) : undefined
const dryRun = !args.includes("--confirm")
const verbose = args.includes("--verbose")

// --- Env / client ---

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const token = process.env.SANITY_API_TOKEN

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

interface CompareResult {
  slug: string
  productType: "cruise" | "tour"
  sourceUrl: string
  source: string
  fetchStatus: string
  extractionStatus: string
  fields: Record<string, ArrayDiff | null | { source: unknown; cms: unknown; match: boolean }>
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

// --- CMS doc lookup ---

// biome-ignore lint/suspicious/noExplicitAny: dynamic Sanity doc
type SanityDoc = Record<string, any>

const ARRAY_FIELDS = ["includes", "excludes", "highlights"] as const

async function findTranslationDoc(
  slug: string,
  type: "cruise" | "tour",
): Promise<{ _id: string; doc: SanityDoc } | null> {
  const parentType = type === "cruise" ? "cruise" : "tour"
  const translationType = type === "cruise" ? "cruiseTranslation" : "tourTranslation"

  const results = await client.fetch<SanityDoc[]>(
    `*[_type == "${translationType}" && language == "en" && !(_id in path("drafts.**")) && ${parentType}->slug.current == $slug]{ _id, includes, excludes, highlights }`,
    { slug },
  )

  if (!results || results.length === 0) return null
  return { _id: results[0]._id, doc: results[0] }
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
    (r) =>
      r.extractionStatus === "ok" &&
      !r.error &&
      r.summary.totalMissing >= minMissing,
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

    const { _id: docId, doc } = found
    const tx = client.transaction()
    let docItemsAdded = 0
    const fieldsEnriched: EnrichmentOutcome["fieldsEnriched"] = []

    for (const field of ARRAY_FIELDS) {
      if (fieldFilter && field !== fieldFilter) continue

      const diff = result.fields[field] as ArrayDiff | null | undefined
      if (!diff || !("missingFromCms" in diff)) continue
      if (diff.missingFromCms.length === 0) continue

      const existing = (doc[field] as string[] | null) ?? []
      const newItems = diff.missingFromCms

      // Deduplicate: don't add items that already exist (case-insensitive)
      const existingLower = new Set(existing.map((s) => s.toLowerCase().trim()))
      const toAdd = newItems.filter((item) => !existingLower.has(item.toLowerCase().trim()))

      if (toAdd.length === 0) continue

      const merged = [...existing, ...toAdd]
      tx.patch(docId, (p) => p.set({ [field]: merged }))

      fieldsEnriched.push({
        field,
        itemsAdded: toAdd.length,
        items: toAdd,
        existingCount: existing.length,
      })
      docItemsAdded += toAdd.length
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
        const summary = fieldsEnriched
          .map((f) => `${f.field}+${f.itemsAdded}`)
          .join(", ")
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
