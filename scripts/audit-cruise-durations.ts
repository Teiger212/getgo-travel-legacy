/**
 * Flags cruises with implausible durations.
 *
 * Ha Long Bay cruises are typically 0-3 nights. Anything >= 4 nights (5+ days)
 * is suspect and likely a data entry error. Also flags null/undefined durations.
 *
 * Usage:
 *   pnpm exec tsx scripts/audit-cruise-durations.ts
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Thresholds ---

const SUSPECT_NIGHTS_MIN = 4 // durationNights >= 4 is flagged

// --- Types ---

interface CruiseDoc {
  _id: string
  slug: { current: string } | null
  name: string | null
  durationNights: number | null
  durationDays: number | null
}

interface AuditEntry {
  slug: string
  name: string
  durationNights: number | null
  durationDays: number | null
  status: "SUSPECT" | "NULL" | "OK"
}

interface AuditReport {
  runAt: string
  dataset: string
  total: number
  suspect: number
  null: number
  ok: number
  entries: AuditEntry[]
}

// --- Main ---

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

  console.log(`\n[AUDIT] Cruise duration audit against dataset "${dataset}"\n`)

  const cruises = await client.fetch<CruiseDoc[]>(`
    *[_type == "cruise" && !(_id in path("drafts.**"))] {
      _id,
      slug,
      name,
      durationNights,
      durationDays
    } | order(name asc)
  `)

  console.log(`Fetched ${cruises.length} cruise parent docs\n`)

  // --- Classify ---

  const entries: AuditEntry[] = cruises.map((c) => {
    const slug = c.slug?.current ?? "(no slug)"
    const name = c.name ?? "(unnamed)"
    const nights = c.durationNights ?? null
    const days = c.durationDays ?? null

    let status: AuditEntry["status"]
    if (nights == null) {
      status = "NULL"
    } else if (nights >= SUSPECT_NIGHTS_MIN) {
      status = "SUSPECT"
    } else {
      status = "OK"
    }

    return { slug, name, durationNights: nights, durationDays: days, status }
  })

  // --- Counts ---

  const suspectCount = entries.filter((e) => e.status === "SUSPECT").length
  const nullCount = entries.filter((e) => e.status === "NULL").length
  const okCount = entries.filter((e) => e.status === "OK").length

  // --- Duration distribution ---

  const nightsBuckets: Record<string, number> = {}
  for (const e of entries) {
    const key = e.durationNights == null ? "null" : String(e.durationNights)
    nightsBuckets[key] = (nightsBuckets[key] || 0) + 1
  }

  // --- Console table ---

  console.log("=== All cruises ===\n")
  console.log(
    `${"SLUG".padEnd(40)} ${"NAME".padEnd(40)} ${"NIGHTS".padStart(6)} ${"DAYS".padStart(5)} STATUS`,
  )
  console.log("-".repeat(100))

  for (const e of entries) {
    const marker = e.status === "OK" ? "" : ` <-- ${e.status}`
    console.log(
      `${e.slug.padEnd(40)} ${(e.name ?? "").slice(0, 38).padEnd(40)} ${String(e.durationNights ?? "-").padStart(6)} ${String(e.durationDays ?? "-").padStart(5)}${marker}`,
    )
  }

  console.log()
  console.log("=== Duration distribution (nights) ===\n")
  for (const [nights, count] of Object.entries(nightsBuckets).sort((a, b) => {
    if (a[0] === "null") return -1
    if (b[0] === "null") return 1
    return Number(a[0]) - Number(b[0])
  })) {
    console.log(`  ${nights.padStart(4)} nights: ${count}`)
  }

  console.log()
  console.log("=== Summary ===\n")
  console.log(`  Total:   ${entries.length}`)
  console.log(`  OK:      ${okCount}`)
  console.log(`  SUSPECT: ${suspectCount} (durationNights >= ${SUSPECT_NIGHTS_MIN})`)
  console.log(`  NULL:    ${nullCount}`)

  // --- Write JSON ---

  const report: AuditReport = {
    runAt: new Date().toISOString(),
    dataset,
    total: entries.length,
    suspect: suspectCount,
    null: nullCount,
    ok: okCount,
    entries,
  }

  const outDir = resolve(process.cwd(), "scripts/output")
  mkdirSync(outDir, { recursive: true })

  const outPath = resolve(outDir, "cruise-duration-audit.json")
  writeFileSync(outPath, JSON.stringify(report, null, 2))

  console.log(`\nFull report: ${outPath}\n`)

  if (suspectCount > 0 || nullCount > 0) {
    console.log(
      `⚠ ${suspectCount + nullCount} cruise(s) need attention (${suspectCount} suspect, ${nullCount} null)`,
    )
  } else {
    console.log("All cruises have plausible durations.")
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
