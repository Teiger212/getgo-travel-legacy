/**
 * Fix cruise `durationNights` data quality issues identified by the pre-migration audit.
 *
 * Two categories of fix:
 *
 *   Category A: cruises with null durationNights (8 docs on staging as of 2026-04-10)
 *     - If the English cruiseTranslation `duration` string (or the cruise internalName)
 *       contains "day trip" → set durationNights = 0
 *     - Otherwise → default to durationNights = 1 (standard Ha Long Bay overnight cruise)
 *       and flag for manual verification in the dry-run output
 *
 *   Category B: cruises with durationNights = 1 BUT translation says "1 Day" or
 *   "1 Day / 0 Nights" (10 docs on staging as of 2026-04-10)
 *     - These are day cruises where the importer set nights = 1 as a default.
 *       The translation string is the ground truth.
 *     - Set durationNights = 0
 *
 * The script discovers affected docs dynamically via GROQ — no hardcoded ID list.
 * Re-running after a partial fix is safe (idempotent).
 *
 * Dry-run default. Use `--confirm` to apply changes live.
 *
 * Usage:
 *   pnpm exec tsx scripts/fix-cruise-duration-nights.ts           # dry-run
 *   pnpm exec tsx scripts/fix-cruise-duration-nights.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- Types ---

interface CruiseWithTranslation {
  _id: string
  internalName: string
  durationNights: number | null
  englishDuration: string | null
}

interface FixEntry {
  docId: string
  name: string
  currentNights: number | null
  newNights: number
  reason: string
  category: "A-null" | "B-mismatch"
  needsManualReview: boolean
}

// --- CLI + env ---

const dryRun = !process.argv.includes("--confirm")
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

  const mode = dryRun ? "[DRY RUN]" : "[LIVE]"
  console.log(`\n${mode} Fixing cruise durationNights on dataset "${dataset}"\n`)

  // --- Fetch all cruises with their English translation duration string ---

  const cruises = await client.fetch<CruiseWithTranslation[]>(`
    *[_type == "cruise" && !(_id in path("drafts.**"))] {
      _id,
      internalName,
      durationNights,
      "englishDuration": *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0].duration
    }
  `)

  console.log(`Scanned ${cruises.length} cruise parent docs.\n`)

  // --- Identify fix candidates ---

  const fixes: FixEntry[] = []

  for (const cruise of cruises) {
    const name = cruise.internalName ?? "(unknown)"
    const durationStr = (cruise.englishDuration ?? "").toLowerCase().trim()
    const nameLower = name.toLowerCase()

    // Category A: null durationNights
    if (cruise.durationNights == null) {
      // A-trip: the product is explicitly a day trip
      const isDayTrip =
        durationStr.includes("day trip") ||
        nameLower.includes("day trip") ||
        nameLower.includes("one day") ||
        nameLower.includes("day cruise")

      fixes.push({
        docId: cruise._id,
        name,
        currentNights: cruise.durationNights,
        newNights: isDayTrip ? 0 : 1,
        reason: isDayTrip
          ? "Null nights + day-trip signal in name/translation → 0 nights"
          : "Null nights + no day-trip signal → default to 1 night (OVERNIGHT CRUISE ASSUMED)",
        category: "A-null",
        needsManualReview: !isDayTrip,
      })
      continue
    }

    // Category B: durationNights = 1 but translation string says "1 Day" or "1 Day / 0 Nights"
    // — data inconsistency, translation is ground truth
    if (cruise.durationNights === 1 && durationStr !== "") {
      // Match "1 Day / 0 Nights" or "1 Day" (not "1 Day / N Nights" where N > 0)
      const isDayCruise =
        /^1\s*day(\s*\/\s*0\s*nights?)?$/i.test(durationStr) ||
        /^1\s*day\s*trip$/i.test(durationStr)

      if (isDayCruise) {
        fixes.push({
          docId: cruise._id,
          name,
          currentNights: cruise.durationNights,
          newNights: 0,
          reason: `durationNights = 1 but translation = "${cruise.englishDuration}" → 0 nights`,
          category: "B-mismatch",
          needsManualReview: false,
        })
      }
    }
  }

  const categoryA = fixes.filter((f) => f.category === "A-null")
  const categoryB = fixes.filter((f) => f.category === "B-mismatch")
  const needsReview = fixes.filter((f) => f.needsManualReview)

  console.log("=== Category A: null durationNights ===")
  console.log(`  ${categoryA.length} cruises will be fixed.`)
  for (const f of categoryA) {
    const flag = f.needsManualReview ? " ⚠ MANUAL REVIEW" : ""
    console.log(`  - ${f.name}`)
    console.log(`    old: null → new: ${f.newNights} (${f.reason})${flag}`)
  }
  console.log()

  console.log("=== Category B: durationNights = 1 but translation says day cruise ===")
  console.log(`  ${categoryB.length} cruises will be fixed.`)
  for (const f of categoryB) {
    console.log(`  - ${f.name}`)
    console.log(`    old: ${f.currentNights} → new: ${f.newNights} (${f.reason})`)
  }
  console.log()

  if (needsReview.length > 0) {
    console.log(`⚠ ${needsReview.length} cruise(s) flagged for manual review:`)
    for (const f of needsReview) {
      console.log(`  - ${f.name} (${f.docId})`)
      console.log(`    Will be set to durationNights = ${f.newNights} (assumed overnight).`)
      console.log(
        `    Verify in Sanity Studio after the fix runs, or cancel now if the default is wrong.`,
      )
    }
    console.log()
  }

  // --- Write JSON log ---

  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "-")
    .slice(0, 19)
  const LOG_PATH = resolve(OUT_DIR, `cruise-duration-nights-fix-${timestamp}.json`)

  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(
    LOG_PATH,
    JSON.stringify({ runAt: new Date().toISOString(), dryRun, fixes }, null, 2),
  )
  console.log(`Full log: ${LOG_PATH}`)
  console.log()

  if (fixes.length === 0) {
    console.log("No fixes needed. Exiting.")
    return
  }

  if (dryRun) {
    console.log(
      `${mode} Would patch ${fixes.length} cruise parent docs. Pass --confirm to apply.`,
    )
    return
  }

  // --- Live write ---

  console.log(`Committing transaction for ${fixes.length} patches...`)
  const transaction = client.transaction()

  for (const f of fixes) {
    transaction.patch(f.docId, (patch) => patch.set({ durationNights: f.newNights }))
  }

  const result = await transaction.commit()
  console.log(`✅ Patched ${fixes.length} cruise docs. Transaction: ${result.transactionId}`)
}

if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
