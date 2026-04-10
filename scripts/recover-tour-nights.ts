/**
 * Recover tour `durationNights` values lost during the cruise/tour shape
 * migration on 2026-04-10T12:52:51Z.
 *
 * Context: `scripts/migrate-cruise-tour-shape.ts` Batch 4 unset the
 * `tourTranslation.duration` free-form string field and Batch 3 initialized
 * the new `tour.durationNights` parent field to `null` instead of deriving it
 * from the existing duration strings. For tours that had strings like
 * "15 Days / 14 Nights", this caused a user-visible regression: once
 * `formatDuration(durationDays, durationNights)` goes live, those cards
 * render as days-only ("15 Days") instead of days-and-nights ("15 Days / 14 Nights").
 *
 * Recovery path: fetch pre-migration state via Sanity history API
 * (time=2026-04-10T12:52:00Z), parse the historical `duration` string, and
 * patch the parent tour doc with the recovered `durationNights` value.
 *
 * History survey (see `scripts/output/tour-duration-history-*.json`):
 *   - 243/286 tours had days-only strings → no nights to recover, no fix needed
 *   - 43/286 tours had days-nights strings → recoverable via this script
 *   - 0 unparseable, 0 missing
 *
 * Cross-validation: for every recovered tour, compare the historical `days`
 * value to the current `tour.durationDays`. Mismatches are flagged and skipped
 * by default — they indicate a deeper data quality issue the editor should
 * resolve manually.
 *
 * Dry-run default. Use `--confirm` to apply changes live.
 *
 * Usage:
 *   pnpm exec tsx scripts/recover-tour-nights.ts           # dry-run
 *   pnpm exec tsx scripts/recover-tour-nights.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "@sanity/client"

// Must match the timestamp used in the history survey. Batch 4 started at
// 2026-04-10T12:52:51Z so any time before that returns pre-migration state.
const BEFORE_MIGRATION = "2026-04-10T12:52:00Z"

const DAYS_NIGHTS_RE =
  /^\s*(\d+)\s*(?:d|day|days)\s*(?:\/|,|-|\s)\s*(\d+)\s*(?:n|night|nights)\s*$/i
const COMPACT_RE = /^\s*(\d+)\s*d\s*(\d+)\s*n\s*$/i

function parseDaysNights(s: string): { days: number; nights: number } | null {
  let m = s.match(DAYS_NIGHTS_RE)
  if (m) return { days: Number(m[1]), nights: Number(m[2]) }
  m = s.match(COMPACT_RE)
  if (m) return { days: Number(m[1]), nights: Number(m[2]) }
  return null
}

interface TourTranslationRef {
  _id: string
  tourRef: string
}

interface TourCurrent {
  _id: string
  internalName: string
  durationDays: number | null
  durationNights: number | null
}

interface RecoveryEntry {
  translationId: string
  tourId: string
  tourName: string
  historicalDuration: string
  historicalDays: number
  historicalNights: number
  currentDurationDays: number | null
  currentDurationNights: number | null
  action: "patch" | "skip-mismatch" | "skip-already-set" | "skip-no-parent"
  reason: string
}

const dryRun = !process.argv.includes("--confirm")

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
  console.log(`\n${mode} Recovering tour durationNights on dataset "${dataset}"`)
  console.log(`Pre-migration snapshot time: ${BEFORE_MIGRATION}\n`)

  // --- Step 1: list all tourTranslation docs (ids + parent ref) ---

  const translations = await client.fetch<TourTranslationRef[]>(
    `*[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))] {
      _id,
      "tourRef": tour._ref
    }`,
  )
  console.log(`Scanning ${translations.length} tourTranslation docs...\n`)

  // --- Step 2: build a map of current parent tour state (for cross-validation + idempotency) ---

  const currentTours = await client.fetch<TourCurrent[]>(
    `*[_type == "tour" && !(_id in path("drafts.**"))] {
      _id, internalName, durationDays, durationNights
    }`,
  )
  const currentById = new Map(currentTours.map((t) => [t._id, t]))

  // --- Step 3: fetch historical state for each translation, identify recoverables ---

  const entries: RecoveryEntry[] = []
  let i = 0
  for (const { _id, tourRef } of translations) {
    i++
    if (i % 40 === 0) console.log(`  scanned ${i}/${translations.length}`)

    let historicalDuration: string | null = null
    try {
      const resp = await client.request<{
        documents: Array<{ _id: string; duration?: string }>
      }>({
        uri: `/data/history/${dataset}/documents/${encodeURIComponent(_id)}?time=${BEFORE_MIGRATION}`,
      })
      historicalDuration = resp.documents[0]?.duration ?? null
    } catch (err: unknown) {
      const e = err as { message?: string }
      console.error(`  FAIL history fetch ${_id}: ${e.message}`)
      continue
    }

    if (!historicalDuration) continue // no duration field existed, nothing to recover

    const parsed = parseDaysNights(historicalDuration)
    if (!parsed) continue // days-only or unparseable, nothing to recover

    const current = currentById.get(tourRef)
    if (!current) {
      entries.push({
        translationId: _id,
        tourId: tourRef,
        tourName: "(parent not found)",
        historicalDuration,
        historicalDays: parsed.days,
        historicalNights: parsed.nights,
        currentDurationDays: null,
        currentDurationNights: null,
        action: "skip-no-parent",
        reason: "Parent tour doc missing or is a draft",
      })
      continue
    }

    // Idempotency: skip if already recovered
    if (current.durationNights != null && current.durationNights === parsed.nights) {
      entries.push({
        translationId: _id,
        tourId: tourRef,
        tourName: current.internalName ?? "(unknown)",
        historicalDuration,
        historicalDays: parsed.days,
        historicalNights: parsed.nights,
        currentDurationDays: current.durationDays,
        currentDurationNights: current.durationNights,
        action: "skip-already-set",
        reason: `durationNights already = ${parsed.nights}`,
      })
      continue
    }

    // Cross-validation: historical days should match current durationDays.
    // If they diverge, something is wrong (e.g. the migration fixed durationDays
    // separately, or the old duration string was itself inconsistent with
    // durationDays). Skip and flag for manual review.
    if (current.durationDays != null && parsed.days !== current.durationDays) {
      entries.push({
        translationId: _id,
        tourId: tourRef,
        tourName: current.internalName ?? "(unknown)",
        historicalDuration,
        historicalDays: parsed.days,
        historicalNights: parsed.nights,
        currentDurationDays: current.durationDays,
        currentDurationNights: current.durationNights,
        action: "skip-mismatch",
        reason: `historical days (${parsed.days}) != current durationDays (${current.durationDays})`,
      })
      continue
    }

    entries.push({
      translationId: _id,
      tourId: tourRef,
      tourName: current.internalName ?? "(unknown)",
      historicalDuration,
      historicalDays: parsed.days,
      historicalNights: parsed.nights,
      currentDurationDays: current.durationDays,
      currentDurationNights: current.durationNights,
      action: "patch",
      reason: `Recover durationNights = ${parsed.nights} from "${historicalDuration}"`,
    })
  }

  // --- Step 4: summarize ---

  const toPatch = entries.filter((e) => e.action === "patch")
  const mismatches = entries.filter((e) => e.action === "skip-mismatch")
  const alreadySet = entries.filter((e) => e.action === "skip-already-set")
  const noParent = entries.filter((e) => e.action === "skip-no-parent")

  console.log(`\n=== SCAN COMPLETE ===`)
  console.log(`  Total candidates: ${entries.length}`)
  console.log(`  To patch:         ${toPatch.length}`)
  console.log(`  Already set:      ${alreadySet.length}`)
  console.log(`  Days mismatch:    ${mismatches.length} (skipped, needs manual review)`)
  console.log(`  Missing parent:   ${noParent.length}\n`)

  if (toPatch.length > 0) {
    console.log("=== Will patch ===")
    for (const e of toPatch) {
      console.log(`  - ${e.tourName}`)
      console.log(
        `    ${e.currentDurationDays}D / null → ${e.currentDurationDays}D / ${e.historicalNights}N  (from "${e.historicalDuration}")`,
      )
    }
    console.log()
  }

  if (mismatches.length > 0) {
    console.log("=== Day-count mismatches (skipped) ===")
    for (const e of mismatches) {
      console.log(`  - ${e.tourName}`)
      console.log(
        `    history: "${e.historicalDuration}" (${e.historicalDays}D/${e.historicalNights}N)  current durationDays: ${e.currentDurationDays}`,
      )
    }
    console.log()
  }

  // --- Step 5: write log ---

  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "-")
    .slice(0, 19)
  const LOG_PATH = resolve(OUT_DIR, `tour-nights-recovery-${timestamp}.json`)
  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(
    LOG_PATH,
    JSON.stringify(
      {
        runAt: new Date().toISOString(),
        dryRun,
        dataset,
        beforeMigration: BEFORE_MIGRATION,
        summary: {
          total: entries.length,
          toPatch: toPatch.length,
          alreadySet: alreadySet.length,
          mismatches: mismatches.length,
          noParent: noParent.length,
        },
        entries,
      },
      null,
      2,
    ),
  )
  console.log(`Full log: ${LOG_PATH}\n`)

  if (toPatch.length === 0) {
    console.log("Nothing to patch. Exiting.")
    return
  }

  if (dryRun) {
    console.log(`${mode} Would patch ${toPatch.length} tour parent docs. Pass --confirm to apply.`)
    return
  }

  // --- Step 6: live write ---

  console.log(`Committing transaction for ${toPatch.length} patches...`)
  const transaction = client.transaction()
  for (const e of toPatch) {
    transaction.patch(e.tourId, (patch) => patch.set({ durationNights: e.historicalNights }))
  }
  const result = await transaction.commit()
  console.log(`✅ Patched ${toPatch.length} tour docs. Transaction: ${result.transactionId}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
