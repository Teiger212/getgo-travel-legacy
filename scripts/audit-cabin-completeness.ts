/**
 * Cabin Completeness Audit
 *
 * Per-cruise CSV of cabinTypes field coverage. Source classified via source-url-map.json.
 *
 * Run: pnpm exec tsx scripts/audit-cabin-completeness.ts [--suffix before|after]
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

const args = process.argv.slice(2)
const suffixIdx = args.indexOf("--suffix")
const suffix = suffixIdx >= 0 ? args[suffixIdx + 1] : ""

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "staging"
const token = process.env.SANITY_API_TOKEN

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2024-01-01",
  token,
  useCdn: false,
})

const FIELDS = [
  "name",
  "slug",
  "image",
  "subtitle",
  "description",
  "size",
  "price",
  "amenities",
  "bedType",
  "viewType",
  "hasBalcony",
] as const

type Field = (typeof FIELDS)[number]

// biome-ignore lint/suspicious/noExplicitAny: Sanity untyped
function present(value: any, field: Field): boolean {
  if (value === null || value === undefined) return false
  if (field === "image") return !!(value && typeof value === "object" && value.asset?._ref)
  if (field === "slug") return !!(value && typeof value === "object" && value.current)
  if (field === "amenities") return Array.isArray(value) && value.length > 0
  if (field === "hasBalcony") return value === true
  if (field === "price") return typeof value === "number" && value > 0
  if (typeof value === "string") return value.trim().length > 0
  return !!value
}

function classifySource(url: string | undefined): "vietnamescape" | "indochina" | "unknown" {
  if (!url) return "unknown"
  if (url.startsWith("https://www.vietnamescapetours.com/")) return "vietnamescape"
  if (url.startsWith("https://indochinatodaytravel.com/")) return "indochina"
  return "unknown"
}

async function main() {
  const urlMapPath = resolve(process.cwd(), "scripts/output/source-url-map.json")
  const urlMap: Record<string, string> = JSON.parse(readFileSync(urlMapPath, "utf-8"))

  const cruises: Array<{
    _id: string
    slug: string
    internalName: string | null
    transId: string | null
    cabinTypes: Array<Record<string, unknown>> | null
  }> = await client.fetch(`*[_type == "cruise" && !(_id in path("drafts.**"))]{
    _id,
    "slug": slug.current,
    internalName,
    "transId": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0]._id,
    "cabinTypes": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0].cabinTypes
  } | order(slug asc)`)

  const rows: string[] = []
  rows.push(
    [
      "slug",
      "source",
      "cabinCount",
      ...FIELDS.map((f) => `${f}%`),
      "hasStructuredFields",
      "needsReview",
    ].join(","),
  )

  const summary = {
    total: 0,
    bySource: { vietnamescape: 0, indochina: 0, unknown: 0 },
    cabinsBySource: { vietnamescape: 0, indochina: 0, unknown: 0 },
    fieldTotals: {} as Record<Field, { filled: number; total: number }>,
    fieldBySource: {} as Record<string, Record<Field, { filled: number; total: number }>>,
  }
  for (const f of FIELDS) summary.fieldTotals[f] = { filled: 0, total: 0 }
  for (const s of ["vietnamescape", "indochina", "unknown"] as const) {
    summary.fieldBySource[s] = {} as Record<Field, { filled: number; total: number }>
    for (const f of FIELDS) summary.fieldBySource[s][f] = { filled: 0, total: 0 }
  }

  for (const c of cruises) {
    summary.total++
    const url = urlMap[`cruise:${c.slug}`]
    const source = classifySource(url)
    summary.bySource[source]++

    const cabins = c.cabinTypes || []
    summary.cabinsBySource[source] += cabins.length

    const fieldStats: Record<Field, number> = {} as Record<Field, number>
    for (const f of FIELDS) fieldStats[f] = 0

    for (const cab of cabins) {
      for (const f of FIELDS) {
        if (present((cab as Record<string, unknown>)[f], f)) {
          fieldStats[f]++
          summary.fieldTotals[f].filled++
          summary.fieldBySource[source][f].filled++
        }
        summary.fieldTotals[f].total++
        summary.fieldBySource[source][f].total++
      }
    }

    const pct = (n: number) => (cabins.length ? Math.round((100 * n) / cabins.length) : 0)
    const structured =
      fieldStats.size > 0 ||
      fieldStats.viewType > 0 ||
      fieldStats.bedType > 0 ||
      fieldStats.hasBalcony > 0
    const needsReview =
      cabins.length > 0 &&
      source === "vietnamescape" &&
      (fieldStats.image < cabins.length || fieldStats.size < cabins.length)

    rows.push(
      [
        c.slug,
        source,
        cabins.length,
        ...FIELDS.map((f) => pct(fieldStats[f])),
        structured ? "yes" : "no",
        needsReview ? "yes" : "no",
      ].join(","),
    )
  }

  const outDir = resolve(process.cwd(), "scripts/output")
  mkdirSync(outDir, { recursive: true })
  const outName = suffix ? `cabin-completeness-${suffix}.csv` : "cabin-completeness.csv"
  const outPath = resolve(outDir, outName)
  writeFileSync(outPath, rows.join("\n") + "\n")

  console.log(`\n=== Cabin Completeness Audit (${dataset}) ===\n`)
  console.log(`Total cruise docs: ${summary.total}`)
  console.log(
    `  vietnamescape: ${summary.bySource.vietnamescape} (${summary.cabinsBySource.vietnamescape} cabins)`,
  )
  console.log(
    `  indochina:     ${summary.bySource.indochina} (${summary.cabinsBySource.indochina} cabins)`,
  )
  console.log(
    `  unknown:       ${summary.bySource.unknown} (${summary.cabinsBySource.unknown} cabins)`,
  )

  console.log(`\nField coverage (% of cabin entries):`)
  console.log(["source".padEnd(15), ...FIELDS.map((f) => f.padStart(10))].join(""))
  for (const s of ["vietnamescape", "indochina", "unknown"] as const) {
    const row = [s.padEnd(15)]
    for (const f of FIELDS) {
      const { filled, total } = summary.fieldBySource[s][f]
      const pct = total ? Math.round((100 * filled) / total) : 0
      row.push(`${pct}%`.padStart(10))
    }
    console.log(row.join(""))
  }
  const row = ["TOTAL".padEnd(15)]
  for (const f of FIELDS) {
    const { filled, total } = summary.fieldTotals[f]
    const pct = total ? Math.round((100 * filled) / total) : 0
    row.push(`${pct}%`.padStart(10))
  }
  console.log(row.join(""))

  console.log(`\nWrote: ${outPath}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
