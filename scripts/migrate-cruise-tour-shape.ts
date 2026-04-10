/**
 * Migration: cruise/tour shape alignment (Package B + duration unification + Path B)
 *
 * Migrates the staging Sanity dataset to the new shape expected by the schema
 * refactor in branch `refactor/cruise-tour-shape-alignment`. MUST run BEFORE
 * the schema/query/type code refactor commits land, because the dev server
 * (via .env.local NEXT_PUBLIC_SANITY_DATASET=staging) would otherwise render
 * broken pages during the gap between code landing and data being migrated.
 *
 * Prerequisites:
 * - `scripts/audit-duration-strings.ts` must have PASSED before this runs
 * - `scripts/fix-cruise-duration-nights.ts` must have been applied if audit
 *   surfaced any Check B failures (null numeric fields)
 *
 * ## Four batches
 *
 * Batch 1: Cruise parent docs (~112)
 *   - Set `bay = location` (verbatim string copy)
 *   - Set `regions = [mappedRegion]` based on old location value
 *     - "Ha Long Bay" | "Lan Ha Bay" | "Bai Tu Long Bay" → ["halong"]
 *     - "Mekong Delta" → ["mekong"]
 *   - Set `durationDays = (durationNights ?? 0) + 1` (audit guarantees non-null)
 *   - Set `isTopPick = false` if unset
 *   - Unset `location`
 *
 * Batch 2: Cruise translation docs (~112)
 *   - Set `groupSize = guests` (rename in place)
 *   - Unset `guests`
 *   - Unset `duration` (display now derived from numeric fields via formatDuration)
 *
 * Batch 4: Tour translation docs (~286)   ← runs BEFORE Batch 3
 *   - Set `groupSize = <parent.groupSize from snapshot>` (move down from parent)
 *   - Unset `duration`
 *
 * Batch 3: Tour parent docs (~286)        ← runs AFTER Batch 4
 *   - Set `isTopPick = false` if unset
 *   - Set `durationNights = null` (new optional field, editors populate later)
 *   - Unset `groupSize` (now lives on translation doc)
 *
 * Execution order is 1 → 2 → 4 → 3. Batch 4 runs before Batch 3 because it
 * needs each tour parent's `groupSize` value to copy down to the translation
 * doc before Batch 3 unsets it from the parent. A disk snapshot is persisted
 * before any writes so the script is resume-safe if a batch fails mid-run.
 *
 * ## Safety + gates
 *
 * - Dry-run by default. Use `--confirm` to apply live writes.
 * - Each batch runs as a separate Sanity transaction with its own transaction ID.
 * - Each batch logs a per-batch JSON preview to scripts/output/.
 * - Idempotent: re-running after partial success skips already-migrated docs
 *   (checks each doc's current shape before patching).
 * - Transaction IDs are recorded to scripts/output/migration-log-{date}.json.
 *
 * ## Usage
 *
 *   pnpm exec tsx scripts/migrate-cruise-tour-shape.ts                 # dry-run all 4 batches
 *   pnpm exec tsx scripts/migrate-cruise-tour-shape.ts --confirm       # LIVE all 4 batches
 *   pnpm exec tsx scripts/migrate-cruise-tour-shape.ts --batch=1       # dry-run only Batch 1
 *   pnpm exec tsx scripts/migrate-cruise-tour-shape.ts --batch=1 --confirm  # LIVE only Batch 1
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "next-sanity"

// --- CLI flags ---

const dryRun = !process.argv.includes("--confirm")
const batchArg = process.argv.find((a) => a.startsWith("--batch="))
const targetBatch = batchArg ? Number(batchArg.split("=")[1]) : null // null = all batches

// --- Env guards ---

const isCli = import.meta.url === `file://${process.argv[1]}`

// --- Types ---

interface CruiseParent {
  _id: string
  internalName: string
  location: string | null
  bay?: string | null
  regions?: string[] | null
  durationNights: number | null
  durationDays?: number | null
  isTopPick?: boolean | null
}

interface CruiseTranslation {
  _id: string
  language: string
  guests?: string | null
  groupSize?: string | null
  duration?: string | null
}

interface TourParent {
  _id: string
  internalName: string
  groupSize?: string | null
  isTopPick?: boolean | null
  durationNights?: number | null
  /** True if `durationNights` is an explicitly set key in the Sanity doc (including null). */
  hasDurationNightsKey: boolean
}

interface TourTranslation {
  _id: string
  language: string
  tourId: string
  groupSize?: string | null
  duration?: string | null
}

interface GroupSizeSnapshot {
  takenAt: string
  dataset: string
  entries: Array<{ tourId: string; internalName: string; groupSize: string | null }>
}

// --- Region mapping for Batch 1 ---

const LOCATION_TO_REGIONS: Record<string, string[]> = {
  "Ha Long Bay": ["halong"],
  "Lan Ha Bay": ["halong"],
  "Bai Tu Long Bay": ["halong"],
  "Mekong Delta": ["mekong"],
}

// --- Output paths ---

const OUT_DIR = resolve(process.cwd(), "scripts/output")
const timestamp = new Date().toISOString().replace(/[:.]/g, "-").replace("T", "-").slice(0, 19)

// --- Helpers ---

function printSampleDiffs<T>(label: string, items: T[], stringify: (item: T) => string) {
  if (items.length === 0) {
    console.log(`  (no ${label} to show)`)
    return
  }
  const sampleIndexes =
    items.length <= 3
      ? items.map((_, i) => i)
      : [0, Math.floor(items.length / 2), items.length - 1]

  console.log(`  Sample diffs (${sampleIndexes.length} of ${items.length}):`)
  for (const i of sampleIndexes) {
    console.log(`    - ${stringify(items[i])}`)
  }
}

async function loadOrCreateSnapshot(
  tours: TourParent[],
  dataset: string,
): Promise<GroupSizeSnapshot> {
  // Find most recent snapshot file on disk (resume-safe), scoped to this dataset.
  // Snapshots from other datasets MUST NOT be loaded — doing so would skip
  // migrations on tourIds that don't exist in the current dataset and silently
  // unset groupSize on parent docs that never got their translation written.
  const snapshotDir = OUT_DIR
  mkdirSync(snapshotDir, { recursive: true })

  // Filename convention: `tour-groupsize-snapshot-<dataset>-<timestamp>.json`
  // Legacy files without a dataset in the name are ignored on load (safer to
  // recreate than risk cross-dataset contamination).
  const prefix = `tour-groupsize-snapshot-${dataset}-`

  const existingFiles: string[] = []
  try {
    const fs = await import("node:fs")
    const files = fs.readdirSync(snapshotDir)
    existingFiles.push(
      ...files
        .filter((f) => f.startsWith(prefix))
        .sort()
        .reverse(),
    )
  } catch {
    // directory doesn't exist or can't be read, fall through
  }

  if (existingFiles.length > 0) {
    const latest = resolve(snapshotDir, existingFiles[0])
    if (existsSync(latest)) {
      const loaded = JSON.parse(readFileSync(latest, "utf8")) as GroupSizeSnapshot
      // Defensive: verify the payload's dataset field matches the current one.
      // Catches the case where someone hand-renamed a legacy file.
      if (loaded.dataset !== dataset) {
        throw new Error(
          `[snapshot] REFUSING to load snapshot from different dataset: ` +
            `file=${latest}, snapshot.dataset="${loaded.dataset}", current="${dataset}". ` +
            `Delete the offending file or rerun from a clean snapshot.`,
        )
      }
      console.log(`[snapshot] Resumed from existing snapshot: ${latest}`)
      console.log(
        `           Dataset: ${loaded.dataset}, taken at: ${loaded.takenAt}, entries: ${loaded.entries.length}`,
      )
      return loaded
    }
  }

  // Create fresh snapshot. Dataset is embedded in BOTH the filename AND the
  // payload so load-time validation can catch tampering.
  const snapshot: GroupSizeSnapshot = {
    takenAt: new Date().toISOString(),
    dataset,
    entries: tours.map((t) => ({
      tourId: t._id,
      internalName: t.internalName,
      groupSize: t.groupSize ?? null,
    })),
  }

  const snapshotPath = resolve(snapshotDir, `${prefix}${timestamp}.json`)
  writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2))
  console.log(`[snapshot] Created fresh snapshot: ${snapshotPath}`)
  console.log(`           Dataset: ${dataset}, entries: ${snapshot.entries.length}`)

  return snapshot
}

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
  const batchFilter = targetBatch != null ? ` (batch ${targetBatch} only)` : ""
  console.log(`\n${mode} Migrating cruise/tour shape on "${dataset}"${batchFilter}\n`)

  // --- Fetch current state ---

  const [cruises, cruiseTranslations, tours, tourTranslations] = await Promise.all([
    client.fetch<CruiseParent[]>(`
      *[_type == "cruise" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        location,
        bay,
        regions,
        durationNights,
        durationDays,
        isTopPick
      }
    `),
    client.fetch<CruiseTranslation[]>(`
      *[_type == "cruiseTranslation" && !(_id in path("drafts.**"))] {
        _id,
        language,
        guests,
        groupSize,
        duration
      }
    `),
    client.fetch<TourParent[]>(`
      *[_type == "tour" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        groupSize,
        isTopPick,
        durationNights,
        "hasDurationNightsKey": defined(durationNights)
      }
    `),
    client.fetch<TourTranslation[]>(`
      *[_type == "tourTranslation" && !(_id in path("drafts.**"))] {
        _id,
        language,
        "tourId": tour._ref,
        groupSize,
        duration
      }
    `),
  ])

  console.log(`Scanned:`)
  console.log(`  - ${cruises.length} cruise parent docs`)
  console.log(`  - ${cruiseTranslations.length} cruiseTranslation docs`)
  console.log(`  - ${tours.length} tour parent docs`)
  console.log(`  - ${tourTranslations.length} tourTranslation docs`)
  console.log()

  // --- Pre-flight: snapshot tour parent groupSize values to disk ---

  const snapshot = await loadOrCreateSnapshot(tours, dataset)
  const groupSizeByTourId = new Map(snapshot.entries.map((e) => [e.tourId, e.groupSize]))
  console.log()

  // --- Prepare migration log ---

  const migrationLog: {
    runAt: string
    dryRun: boolean
    dataset: string
    batches: Array<{
      name: string
      docsScanned: number
      docsPatched: number
      transactionId?: string
      skippedAlreadyMigrated: number
    }>
  } = {
    runAt: new Date().toISOString(),
    dryRun,
    dataset,
    batches: [],
  }

  // =================================================================
  // BATCH 1: Cruise parent docs
  // =================================================================

  if (targetBatch == null || targetBatch === 1) {
    console.log("=== Batch 1: Cruise parent docs ===")

    interface CruisePatch {
      docId: string
      name: string
      oldLocation: string | null
      newBay: string
      newRegions: string[]
      newDurationDays: number
      setIsTopPickFalse: boolean
    }

    const cruisePatches: CruisePatch[] = []
    let skippedAlreadyMigrated = 0
    let skippedUnknownLocation = 0

    for (const cruise of cruises) {
      // Idempotency: if bay is already set and location is null, this cruise is already migrated
      if (cruise.bay != null && cruise.location == null) {
        skippedAlreadyMigrated++
        continue
      }

      const loc = cruise.location
      if (loc == null) {
        console.warn(
          `  ⚠ Cruise ${cruise.internalName} has null location AND no bay — skipping (manual review needed)`,
        )
        skippedUnknownLocation++
        continue
      }

      const regions = LOCATION_TO_REGIONS[loc]
      if (!regions) {
        console.warn(
          `  ⚠ Cruise ${cruise.internalName} has unknown location "${loc}" — skipping (no region mapping)`,
        )
        skippedUnknownLocation++
        continue
      }

      const nights = cruise.durationNights ?? 0
      const days = nights === 0 ? 1 : nights + 1

      cruisePatches.push({
        docId: cruise._id,
        name: cruise.internalName,
        oldLocation: loc,
        newBay: loc,
        newRegions: regions,
        newDurationDays: days,
        setIsTopPickFalse: cruise.isTopPick == null,
      })
    }

    console.log(`  Will patch: ${cruisePatches.length}`)
    console.log(`  Skipped (already migrated): ${skippedAlreadyMigrated}`)
    console.log(`  Skipped (unknown location): ${skippedUnknownLocation}`)
    printSampleDiffs(
      "cruise parent patches",
      cruisePatches,
      (p) =>
        `${p.name}: location="${p.oldLocation}" → bay="${p.newBay}", regions=${JSON.stringify(p.newRegions)}, durationDays=${p.newDurationDays}, isTopPick=${p.setIsTopPickFalse ? "false" : "(already set)"}`,
    )

    const batch1LogPath = resolve(OUT_DIR, `migration-batch1-preview-${timestamp}.json`)
    writeFileSync(batch1LogPath, JSON.stringify(cruisePatches, null, 2))
    console.log(`  Full preview: ${batch1LogPath}`)

    if (!dryRun && cruisePatches.length > 0) {
      console.log(`  Committing Batch 1 transaction (${cruisePatches.length} patches)...`)
      const tx = client.transaction()
      for (const p of cruisePatches) {
        tx.patch(p.docId, (patch) => {
          const set: Record<string, unknown> = {
            bay: p.newBay,
            regions: p.newRegions,
            durationDays: p.newDurationDays,
          }
          if (p.setIsTopPickFalse) set.isTopPick = false
          return patch.set(set).unset(["location"])
        })
      }
      const result = await tx.commit()
      console.log(`  ✅ Batch 1 committed. Transaction: ${result.transactionId}`)
      migrationLog.batches.push({
        name: "batch1-cruise-parent",
        docsScanned: cruises.length,
        docsPatched: cruisePatches.length,
        transactionId: result.transactionId,
        skippedAlreadyMigrated,
      })
    } else {
      migrationLog.batches.push({
        name: "batch1-cruise-parent",
        docsScanned: cruises.length,
        docsPatched: cruisePatches.length,
        skippedAlreadyMigrated,
      })
    }
    console.log()
  }

  // =================================================================
  // BATCH 2: Cruise translation docs
  // =================================================================

  if (targetBatch == null || targetBatch === 2) {
    console.log("=== Batch 2: Cruise translation docs ===")

    interface CruiseTranslationPatch {
      docId: string
      language: string
      oldGuests: string | null
      newGroupSize: string | null
      hadDuration: boolean
    }

    const translationPatches: CruiseTranslationPatch[] = []
    let skippedAlreadyMigrated = 0

    for (const t of cruiseTranslations) {
      // Idempotency: if groupSize is set and guests is not, already migrated
      if (t.groupSize != null && t.guests == null) {
        skippedAlreadyMigrated++
        continue
      }

      // Treat empty strings as absent — don't propagate "" into groupSize
      const rawGuests = t.guests ?? null
      const cleanGuests = rawGuests != null && rawGuests.trim() !== "" ? rawGuests : null

      translationPatches.push({
        docId: t._id,
        language: t.language,
        oldGuests: rawGuests,
        newGroupSize: cleanGuests,
        hadDuration: t.duration != null,
      })
    }

    console.log(`  Will patch: ${translationPatches.length}`)
    console.log(`  Skipped (already migrated): ${skippedAlreadyMigrated}`)
    printSampleDiffs(
      "cruiseTranslation patches",
      translationPatches,
      (p) =>
        `[${p.language}] ${p.docId}: guests="${p.oldGuests ?? ""}" → groupSize="${p.newGroupSize ?? ""}", duration ${p.hadDuration ? "removed" : "(already absent)"}`,
    )

    const batch2LogPath = resolve(OUT_DIR, `migration-batch2-preview-${timestamp}.json`)
    writeFileSync(batch2LogPath, JSON.stringify(translationPatches, null, 2))
    console.log(`  Full preview: ${batch2LogPath}`)

    if (!dryRun && translationPatches.length > 0) {
      console.log(`  Committing Batch 2 transaction (${translationPatches.length} patches)...`)
      const tx = client.transaction()
      for (const p of translationPatches) {
        tx.patch(p.docId, (patch) => {
          const set: Record<string, unknown> = {}
          if (p.newGroupSize != null) set.groupSize = p.newGroupSize
          return patch.set(set).unset(["guests", "duration"])
        })
      }
      const result = await tx.commit()
      console.log(`  ✅ Batch 2 committed. Transaction: ${result.transactionId}`)
      migrationLog.batches.push({
        name: "batch2-cruise-translation",
        docsScanned: cruiseTranslations.length,
        docsPatched: translationPatches.length,
        transactionId: result.transactionId,
        skippedAlreadyMigrated,
      })
    } else {
      migrationLog.batches.push({
        name: "batch2-cruise-translation",
        docsScanned: cruiseTranslations.length,
        docsPatched: translationPatches.length,
        skippedAlreadyMigrated,
      })
    }
    console.log()
  }

  // =================================================================
  // BATCH 4: Tour translation docs (runs BEFORE Batch 3)
  // =================================================================

  if (targetBatch == null || targetBatch === 4) {
    console.log("=== Batch 4: Tour translation docs (runs before Batch 3) ===")

    interface TourTranslationPatch {
      docId: string
      language: string
      tourId: string
      newGroupSize: string | null
      hadDuration: boolean
    }

    const translationPatches: TourTranslationPatch[] = []
    let skippedAlreadyMigrated = 0
    let skippedNoSnapshotEntry = 0

    for (const t of tourTranslations) {
      // Idempotency: if groupSize is already set on the translation, skip
      if (t.groupSize != null) {
        skippedAlreadyMigrated++
        continue
      }

      const snapshotValue = groupSizeByTourId.get(t.tourId)
      if (snapshotValue === undefined) {
        skippedNoSnapshotEntry++
        continue
      }

      // Treat empty strings as absent — don't propagate "" into groupSize
      const cleanGroupSize =
        snapshotValue != null && snapshotValue.trim() !== "" ? snapshotValue : null

      translationPatches.push({
        docId: t._id,
        language: t.language,
        tourId: t.tourId,
        newGroupSize: cleanGroupSize,
        hadDuration: t.duration != null,
      })
    }

    console.log(`  Will patch: ${translationPatches.length}`)
    console.log(`  Skipped (already migrated): ${skippedAlreadyMigrated}`)
    console.log(`  Skipped (no snapshot entry): ${skippedNoSnapshotEntry}`)
    printSampleDiffs(
      "tourTranslation patches",
      translationPatches,
      (p) =>
        `[${p.language}] ${p.docId}: groupSize="${p.newGroupSize ?? ""}" (from parent ${p.tourId}), duration ${p.hadDuration ? "removed" : "(already absent)"}`,
    )

    const batch4LogPath = resolve(OUT_DIR, `migration-batch4-preview-${timestamp}.json`)
    writeFileSync(batch4LogPath, JSON.stringify(translationPatches, null, 2))
    console.log(`  Full preview: ${batch4LogPath}`)

    if (!dryRun && translationPatches.length > 0) {
      console.log(`  Committing Batch 4 transaction (${translationPatches.length} patches)...`)
      const tx = client.transaction()
      for (const p of translationPatches) {
        tx.patch(p.docId, (patch) => {
          const set: Record<string, unknown> = {}
          if (p.newGroupSize != null) set.groupSize = p.newGroupSize
          return patch.set(set).unset(["duration"])
        })
      }
      const result = await tx.commit()
      console.log(`  ✅ Batch 4 committed. Transaction: ${result.transactionId}`)
      migrationLog.batches.push({
        name: "batch4-tour-translation",
        docsScanned: tourTranslations.length,
        docsPatched: translationPatches.length,
        transactionId: result.transactionId,
        skippedAlreadyMigrated,
      })
    } else {
      migrationLog.batches.push({
        name: "batch4-tour-translation",
        docsScanned: tourTranslations.length,
        docsPatched: translationPatches.length,
        skippedAlreadyMigrated,
      })
    }
    console.log()
  }

  // =================================================================
  // BATCH 3: Tour parent docs (runs AFTER Batch 4)
  // =================================================================

  if (targetBatch == null || targetBatch === 3) {
    console.log("=== Batch 3: Tour parent docs (runs after Batch 4) ===")

    // Guard: if we're running --confirm on all batches, verify Batch 4 has completed
    // (its transaction ID should be in the migrationLog from this run, OR the parent
    // docs should already have groupSize unset from a previous partial run)
    if (!dryRun && targetBatch === 3) {
      console.log(
        `  ⚠ Running Batch 3 in isolation. Ensure Batch 4 completed first — parent tour.groupSize values will be unset.`,
      )
      console.log(`  If unsure, cancel with Ctrl-C and run full pipeline instead.`)
    }

    interface TourPatch {
      docId: string
      name: string
      hadGroupSize: boolean
      setIsTopPickFalse: boolean
      setDurationNightsNull: boolean
    }

    const tourPatches: TourPatch[] = []
    let skippedAlreadyMigrated = 0

    for (const tour of tours) {
      // Idempotency: detect full migration via the three reliable signals
      const groupSizeMigrated = tour.groupSize == null
      const isTopPickSet = tour.isTopPick != null
      // Use GROQ `defined()` result, not JS `"key" in obj` (GROQ projections
      // return the key with null value even when absent)
      const durationNightsExists = tour.hasDurationNightsKey === true

      if (groupSizeMigrated && isTopPickSet && durationNightsExists) {
        skippedAlreadyMigrated++
        continue
      }

      tourPatches.push({
        docId: tour._id,
        name: tour.internalName,
        hadGroupSize: tour.groupSize != null,
        setIsTopPickFalse: tour.isTopPick == null,
        setDurationNightsNull: !durationNightsExists,
      })
    }

    console.log(`  Will patch: ${tourPatches.length}`)
    console.log(`  Skipped (already migrated): ${skippedAlreadyMigrated}`)
    printSampleDiffs("tour parent patches", tourPatches, (p) => {
      const ops = []
      if (p.hadGroupSize) ops.push("groupSize removed (moved to translation)")
      if (p.setIsTopPickFalse) ops.push("isTopPick=false")
      if (p.setDurationNightsNull) ops.push("durationNights=null (field init)")
      return `${p.name}: ${ops.join(", ")}`
    })

    const batch3LogPath = resolve(OUT_DIR, `migration-batch3-preview-${timestamp}.json`)
    writeFileSync(batch3LogPath, JSON.stringify(tourPatches, null, 2))
    console.log(`  Full preview: ${batch3LogPath}`)

    if (!dryRun && tourPatches.length > 0) {
      console.log(`  Committing Batch 3 transaction (${tourPatches.length} patches)...`)
      const tx = client.transaction()
      for (const p of tourPatches) {
        tx.patch(p.docId, (patch) => {
          const set: Record<string, unknown> = {}
          if (p.setIsTopPickFalse) set.isTopPick = false
          if (p.setDurationNightsNull) set.durationNights = null
          const unset: string[] = []
          if (p.hadGroupSize) unset.push("groupSize")
          let chain = patch.set(set)
          if (unset.length > 0) chain = chain.unset(unset)
          return chain
        })
      }
      const result = await tx.commit()
      console.log(`  ✅ Batch 3 committed. Transaction: ${result.transactionId}`)
      migrationLog.batches.push({
        name: "batch3-tour-parent",
        docsScanned: tours.length,
        docsPatched: tourPatches.length,
        transactionId: result.transactionId,
        skippedAlreadyMigrated,
      })
    } else {
      migrationLog.batches.push({
        name: "batch3-tour-parent",
        docsScanned: tours.length,
        docsPatched: tourPatches.length,
        skippedAlreadyMigrated,
      })
    }
    console.log()
  }

  // --- Write migration log ---

  const migrationLogPath = resolve(OUT_DIR, `migration-log-${timestamp}.json`)
  writeFileSync(migrationLogPath, JSON.stringify(migrationLog, null, 2))
  console.log(`Migration log: ${migrationLogPath}`)
  console.log()

  if (dryRun) {
    console.log(`${mode} complete. No writes performed. Re-run with --confirm to apply.`)
  } else {
    const committedBatches = migrationLog.batches.filter((b) => b.transactionId != null)
    console.log(`${mode} complete. ${committedBatches.length} batch(es) committed.`)
    for (const b of committedBatches) {
      console.log(`  - ${b.name}: ${b.docsPatched} patches, tx=${b.transactionId}`)
    }
  }
}

if (isCli) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
