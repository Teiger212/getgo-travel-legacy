/**
 * Replace junk scraped `seo.metaDescription` values on tour/cruise translations.
 *
 * Root cause: the extraction pipeline copied boilerplate from the source site's
 * page chrome into seo.metaDescription for 178 docs (en + vi) — literal
 * "\\ \\ Vietnam \\ \\ Modernday Vietnam is a feast..." and
 * "Categories: Ha Long Bay Luxury Cruises, ..." strings, duplicated across
 * dozens of pages (see reports/seo-audit-2026-07-24.md).
 *
 * Strategy:
 *   - Find translations whose metaDescription matches the junk patterns.
 *   - Derive a replacement from the doc's own (clean) `description`:
 *     whole text if ≤160 chars, else cut at a sentence end, else at a word
 *     boundary with an ellipsis.
 *   - Also differentiates the duplicated Sapa metaTitle pair (en).
 *
 * Dry-run default. Pass --confirm to write. Defaults to NEXT_PUBLIC_SANITY_DATASET
 * (override with --dataset). Production writes require --yes as a second guard.
 *
 * Usage:
 *   pnpm exec tsx scripts/fix-junk-meta-descriptions.ts                          # dry-run
 *   pnpm exec tsx scripts/fix-junk-meta-descriptions.ts --dataset staging --confirm
 *   pnpm exec tsx scripts/fix-junk-meta-descriptions.ts --dataset production --confirm --yes
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const confirm = args.includes("--confirm")
const yes = args.includes("--yes")
const datasetFlag = args.indexOf("--dataset")
const dataset =
  datasetFlag !== -1 ? args[datasetFlag + 1] : (process.env.NEXT_PUBLIC_SANITY_DATASET ?? "staging")

if (confirm && dataset === "production" && !yes) {
  console.error("Refusing to write to production without --yes")
  process.exit(1)
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})

const MAX = 160

function isJunk(s: string | null | undefined): s is string {
  if (!s) return false
  return s.includes("\\\\") || s.startsWith("\\") || s.includes("Categories:") || s.includes("Modernday")
}

/** Trim clean description copy to a metaDescription-sized snippet. */
function toMetaDescription(description: string): string {
  const clean = description.replace(/\s+/g, " ").trim()
  if (clean.length <= MAX) return clean

  // Prefer ending on a full sentence.
  const head = clean.slice(0, MAX)
  const sentenceEnd = Math.max(head.lastIndexOf(". "), head.lastIndexOf("! "), head.lastIndexOf("? "))
  if (sentenceEnd >= 80) return clean.slice(0, sentenceEnd + 1)

  // Fall back to a word boundary.
  const wordEnd = head.lastIndexOf(" ", MAX - 2)
  return `${clean.slice(0, wordEnd).replace(/[,;:]$/, "")}…`
}

interface TranslationDoc {
  _id: string
  _type: "tourTranslation" | "cruiseTranslation"
  language: string
  slug: string | null
  metaDescription: string | null
  description: string | null
}

const docs: TranslationDoc[] = await client.fetch(
  `*[_type in ['tourTranslation','cruiseTranslation']]{
    _id, _type, language,
    "slug": coalesce(tour->slug.current, cruise->slug.current),
    "metaDescription": seo.metaDescription,
    "description": description
  }`,
)

const junkDocs = docs.filter((d) => isJunk(d.metaDescription))
console.log(`dataset=${dataset} | scanned ${docs.length} translations | junk metaDescription: ${junkDocs.length}`)

let skipped = 0
const patches: { _id: string; slug: string | null; language: string; set: Record<string, string> }[] = []

for (const doc of junkDocs) {
  if (!doc.description || doc.description.replace(/\s+/g, " ").trim().length < 60 || isJunk(doc.description)) {
    console.warn(`SKIP (no usable description): ${doc._id} ${doc.language} ${doc.slug}`)
    skipped++
    continue
  }
  patches.push({
    _id: doc._id,
    slug: doc.slug,
    language: doc.language,
    set: { "seo.metaDescription": toMetaDescription(doc.description) },
  })
}

// Differentiate the duplicated Sapa title pair (en): both docs currently render
// "Sapa 3 Days 2 Nights Trekking Tour in Northern Vietnam".
const sapaByBus = docs.find(
  (d) => d.language === "en" && d.slug === "hanoi-sapa-3-days-by-bus-classic-sapa-tour",
)
if (sapaByBus) {
  patches.push({
    _id: sapaByBus._id,
    slug: sapaByBus.slug,
    language: "en",
    set: { "seo.metaTitle": "Classic Sapa Tour by Bus: 3 Days 2 Nights from Hanoi | GetGo Travel" },
  })
}

console.log(`patches: ${patches.length} | skipped: ${skipped}`)
for (const p of patches.slice(0, 8)) {
  console.log(`  ${p.language} ${p.slug}`)
  for (const [k, v] of Object.entries(p.set)) console.log(`    ${k} = ${v}`)
}
if (patches.length > 8) console.log(`  … and ${patches.length - 8} more`)

if (!confirm) {
  console.log("\nDry-run only. Re-run with --confirm to write.")
  process.exit(0)
}

let tx = client.transaction()
for (const p of patches) {
  tx = tx.patch(p._id, (patch) => patch.set(p.set))
}
const result = await tx.commit()
console.log(`Committed ${patches.length} patches in transaction ${result.transactionId}`)
