/**
 * READ-ONLY: Survey tourTranslation `duration` strings from Sanity history API
 * (pre-migration state, 2026-04-10T12:52:00Z) and categorize night-bearing
 * values vs days-only vs unparseable. Used to quantify codex P1 regression.
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { createClient } from "@sanity/client"
import { writeFileSync } from "node:fs"
import { join } from "node:path"

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: "staging",
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN,
  useCdn: false,
})

const DAYS_NIGHTS_RE =
  /^\s*(\d+)\s*(?:d|day|days)\s*(?:\/|,|-|\s)\s*(\d+)\s*(?:n|night|nights)\s*$/i
const DAYS_ONLY_RE = /^\s*(\d+)\s*(?:d|day|days)\s*$/i
const NIGHTS_ONLY_RE = /^\s*(\d+)\s*(?:n|night|nights)\s*$/i
const COMPACT_RE = /^\s*(\d+)\s*d\s*(\d+)\s*n\s*$/i

type Parsed = {
  kind: "days-nights" | "days-only" | "nights-only" | "unparseable"
  days?: number
  nights?: number
}

function parseDuration(s: string): Parsed {
  if (!s?.trim()) return { kind: "unparseable" }
  let m = s.match(DAYS_NIGHTS_RE)
  if (m) return { kind: "days-nights", days: Number(m[1]), nights: Number(m[2]) }
  m = s.match(COMPACT_RE)
  if (m) return { kind: "days-nights", days: Number(m[1]), nights: Number(m[2]) }
  m = s.match(DAYS_ONLY_RE)
  if (m) return { kind: "days-only", days: Number(m[1]) }
  m = s.match(NIGHTS_ONLY_RE)
  if (m) return { kind: "nights-only", nights: Number(m[1]) }
  return { kind: "unparseable" }
}

const BEFORE_MIGRATION = "2026-04-10T12:52:00Z"

async function main() {
  const ids = await client.fetch<Array<{ _id: string; tourRef: string }>>(
    `*[_type == "tourTranslation" && language == "en"] { _id, "tourRef": tour._ref }`,
  )
  console.log(`Fetched ${ids.length} tourTranslation IDs`)

  const results: Array<{
    id: string
    tourRef: string
    duration: string | null
    parsed: Parsed
  }> = []

  let i = 0
  for (const { _id, tourRef } of ids) {
    i++
    if (i % 20 === 0) console.log(`  progress: ${i}/${ids.length}`)
    try {
      const resp = await client.request<{
        documents: Array<{ _id: string; duration?: string }>
      }>({
        uri: `/data/history/staging/documents/${encodeURIComponent(_id)}?time=${BEFORE_MIGRATION}`,
      })
      const doc = resp.documents[0]
      const duration = doc?.duration ?? null
      results.push({
        id: _id,
        tourRef,
        duration,
        parsed: duration ? parseDuration(duration) : { kind: "unparseable" },
      })
    } catch (err: unknown) {
      const e = err as { message?: string }
      console.error(`  FAIL ${_id}: ${e.message}`)
      results.push({ id: _id, tourRef, duration: null, parsed: { kind: "unparseable" } })
    }
  }

  const byKind = results.reduce(
    (acc, r) => {
      acc[r.parsed.kind] = (acc[r.parsed.kind] ?? 0) + 1
      return acc
    },
    {} as Record<string, number>,
  )

  const hasNights = results.filter((r) => r.parsed.kind === "days-nights")
  const noDuration = results.filter((r) => r.duration == null)
  const unparseable = results.filter(
    (r) => r.duration != null && r.parsed.kind === "unparseable",
  )

  console.log("\n--- SUMMARY ---")
  console.log("Total:", results.length)
  console.log("By kind:", byKind)
  console.log("Has nights (recoverable):", hasNights.length)
  console.log("No duration field at all:", noDuration.length)
  console.log("Unparseable (non-null):", unparseable.length)

  if (unparseable.length > 0 && unparseable.length <= 20) {
    console.log("\nUnparseable samples:")
    for (const r of unparseable.slice(0, 20)) console.log(`  "${r.duration}" — ${r.id}`)
  }
  if (hasNights.length > 0) {
    console.log("\nFirst 10 recoverable nights values:")
    for (const r of hasNights.slice(0, 10)) {
      console.log(`  ${r.parsed.days}D/${r.parsed.nights}N — "${r.duration}"`)
    }
  }

  const outPath = join(
    "scripts/output",
    `tour-duration-history-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.json`,
  )
  writeFileSync(outPath, JSON.stringify({ byKind, results }, null, 2))
  console.log(`\nFull results: ${outPath}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
