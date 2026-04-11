/**
 * Migration: move `bestFor` field from cruiseTranslation / tourTranslation docs
 * to their parent cruise / tour docs.
 *
 * Part of Phase 1 of the three-signal editorial model work (PRD #84, plan at
 * plans/three-signal-editorial-model.md). `bestFor` stores language-agnostic
 * audience segment tag IDs (`"couples"`, `"luxury"`, etc). Display strings are
 * resolved at render time via existing `bestFor_*` i18n keys. Keeping the array
 * on the translation doc created 5x editorial burden (duplicated across future
 * locales) and drift risk. This script moves it to the parent doc and cleans up.
 *
 * ## Safety
 *
 * - Dry-run by default. Use `--confirm` to apply live writes.
 * - Idempotent: already-migrated docs are detected and skipped on re-run.
 * - Dataset-scoped snapshot pattern (filename includes dataset; load-time
 *   validation refuses cross-dataset files) — inherited from the codex-review
 *   fixes on PR #82.
 * - Excludes drafts via `!(_id in path("drafts.**"))` — standard pattern.
 * - Per-batch JSON preview in scripts/output/ before committing.
 *
 * ## Expected counts (staging, 2026-04-11)
 *
 * - 112 cruises + 286 tours = 398 parent docs
 * - 112 cruiseTranslation + 286 tourTranslation = 398 translation docs
 * - 0 values to move (all `bestFor` arrays are currently empty on staging)
 * - Effective patches: ~398 cleanup-only unsets (drop the now-empty field
 *   from translation docs so the schema stays consistent)
 *
 * This is a low-risk migration — nothing to lose, schema cleanup only.
 *
 * ## Usage
 *
 *   pnpm exec tsx scripts/move-bestfor-to-parent.ts           # dry-run
 *   pnpm exec tsx scripts/move-bestfor-to-parent.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "@sanity/client"

const dryRun = !process.argv.includes("--confirm")

interface TranslationDoc {
  _id: string
  parentRef: string
  language: string
  bestFor: string[] | null
  /** True if `bestFor` is an explicitly set key in the Sanity doc (including null/empty). */
  hasBestForKey: boolean
}

interface ParentDoc {
  _id: string
  internalName: string
  bestFor: string[] | null
  hasBestForKey: boolean
}

interface Patch {
  type: "cruise" | "tour"
  parentId: string
  translationId: string
  name: string
  action: "move-and-unset" | "unset-only" | "skip-already-migrated"
  bestForValues: string[] | null
}

interface Snapshot {
  takenAt: string
  dataset: string
  entries: Array<{
    parentId: string
    translationId: string
    language: string
    bestFor: string[] | null
  }>
}

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
  const token = process.env.SANITY_API_TOKEN
  const apiVersion = "2024-01-01"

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
  console.log(`\n${mode} Move bestFor from translation to parent on "${dataset}"\n`)

  // --- Dataset-scoped snapshot (resume safety) ---

  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  mkdirSync(OUT_DIR, { recursive: true })

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "-")
    .slice(0, 19)

  const snapshotPrefix = `bestfor-snapshot-${dataset}-`

  // --- Fetch state ---
  //
  // English translations are the source of truth (matches staging reality —
  // only English translations exist). If/when other locales are populated,
  // a follow-up script would reconcile cross-locale drift before running
  // this migration.

  const [cruiseParents, cruiseTranslations, tourParents, tourTranslations] = await Promise.all([
    client.fetch<ParentDoc[]>(`
      *[_type == "cruise" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        bestFor,
        "hasBestForKey": defined(bestFor)
      }
    `),
    client.fetch<TranslationDoc[]>(`
      *[_type == "cruiseTranslation" && language == "en" && !(_id in path("drafts.**"))] {
        _id,
        "parentRef": cruise._ref,
        language,
        bestFor,
        "hasBestForKey": defined(bestFor)
      }
    `),
    client.fetch<ParentDoc[]>(`
      *[_type == "tour" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        bestFor,
        "hasBestForKey": defined(bestFor)
      }
    `),
    client.fetch<TranslationDoc[]>(`
      *[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))] {
        _id,
        "parentRef": tour._ref,
        language,
        bestFor,
        "hasBestForKey": defined(bestFor)
      }
    `),
  ])

  console.log("Scanned:")
  console.log(`  - ${cruiseParents.length} cruise parent docs`)
  console.log(`  - ${cruiseTranslations.length} cruiseTranslation (en) docs`)
  console.log(`  - ${tourParents.length} tour parent docs`)
  console.log(`  - ${tourTranslations.length} tourTranslation (en) docs`)
  console.log()

  // --- Snapshot before writes (resume safety) ---

  const snapshot: Snapshot = {
    takenAt: new Date().toISOString(),
    dataset,
    entries: [
      ...cruiseTranslations.map((t) => ({
        parentId: t.parentRef,
        translationId: t._id,
        language: t.language,
        bestFor: t.bestFor,
      })),
      ...tourTranslations.map((t) => ({
        parentId: t.parentRef,
        translationId: t._id,
        language: t.language,
        bestFor: t.bestFor,
      })),
    ],
  }

  const snapshotPath = resolve(OUT_DIR, `${snapshotPrefix}${timestamp}.json`)
  writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2))
  console.log(`[snapshot] Written: ${snapshotPath}`)
  console.log(`           Dataset: ${dataset}, entries: ${snapshot.entries.length}`)
  console.log()

  // Refuse to resume from a cross-dataset snapshot if somehow another
  // snapshot file exists and has the wrong dataset value
  const existingSnapshots = readdirSync(OUT_DIR)
    .filter((f) => f.startsWith(snapshotPrefix))
    .sort()
  if (existingSnapshots.length > 1) {
    const previous = resolve(OUT_DIR, existingSnapshots[0])
    if (existsSync(previous)) {
      const loaded = JSON.parse(readFileSync(previous, "utf8")) as Snapshot
      if (loaded.dataset !== dataset) {
        throw new Error(
          `[snapshot] Previous snapshot ${previous} is for dataset "${loaded.dataset}", ` +
            `but current dataset is "${dataset}". Refusing to run.`,
        )
      }
    }
  }

  // --- Build patches ---

  const patches: Patch[] = []
  const parentByIdCruise = new Map(cruiseParents.map((p) => [p._id, p]))
  const parentByIdTour = new Map(tourParents.map((p) => [p._id, p]))

  function buildPatches(
    type: "cruise" | "tour",
    translations: TranslationDoc[],
    parentMap: Map<string, ParentDoc>,
  ) {
    for (const t of translations) {
      const parent = parentMap.get(t.parentRef)
      if (!parent) {
        console.warn(`[skip] ${type} translation ${t._id} has no parent ${t.parentRef}`)
        continue
      }

      const translationHasBestFor = t.hasBestForKey
      const parentHasBestFor = parent.hasBestForKey
      const translationHasValues = Array.isArray(t.bestFor) && t.bestFor.length > 0
      const parentHasValues = Array.isArray(parent.bestFor) && parent.bestFor.length > 0

      // Idempotency check: if translation is already clean (no bestFor key)
      // AND parent has the field defined, we're fully migrated
      if (!translationHasBestFor && parentHasBestFor) {
        patches.push({
          type,
          parentId: parent._id,
          translationId: t._id,
          name: parent.internalName,
          action: "skip-already-migrated",
          bestForValues: parent.bestFor,
        })
        continue
      }

      // Move data from translation to parent if translation has values AND
      // parent doesn't (avoids clobbering any parent-side editor work)
      if (translationHasValues && !parentHasValues) {
        patches.push({
          type,
          parentId: parent._id,
          translationId: t._id,
          name: parent.internalName,
          action: "move-and-unset",
          bestForValues: t.bestFor,
        })
        continue
      }

      // Translation has the key but no values (or empty array) — cleanup unset
      // only, don't touch parent
      if (translationHasBestFor) {
        patches.push({
          type,
          parentId: parent._id,
          translationId: t._id,
          name: parent.internalName,
          action: "unset-only",
          bestForValues: null,
        })
        continue
      }

      // Translation doesn't have the field at all — nothing to do
    }
  }

  buildPatches("cruise", cruiseTranslations, parentByIdCruise)
  buildPatches("tour", tourTranslations, parentByIdTour)

  // --- Summarize ---

  const moveAndUnset = patches.filter((p) => p.action === "move-and-unset")
  const unsetOnly = patches.filter((p) => p.action === "unset-only")
  const alreadyMigrated = patches.filter((p) => p.action === "skip-already-migrated")

  console.log("=== SUMMARY ===")
  console.log(`  Patches needed:           ${moveAndUnset.length + unsetOnly.length}`)
  console.log(`    - move-and-unset:       ${moveAndUnset.length}  (data to actually move)`)
  console.log(`    - unset-only:           ${unsetOnly.length}  (cleanup; no data to move)`)
  console.log(`  Already migrated (skip):  ${alreadyMigrated.length}`)
  console.log()

  if (moveAndUnset.length > 0) {
    console.log("=== Move-and-unset (first 10) ===")
    for (const p of moveAndUnset.slice(0, 10)) {
      console.log(`  [${p.type}] ${p.name}`)
      console.log(`    ${JSON.stringify(p.bestForValues)} → parent ${p.parentId}, unset from ${p.translationId}`)
    }
    console.log()
  }

  // --- Preview log ---

  const previewPath = resolve(OUT_DIR, `bestfor-migration-preview-${timestamp}.json`)
  writeFileSync(
    previewPath,
    JSON.stringify(
      {
        runAt: new Date().toISOString(),
        dryRun,
        dataset,
        summary: {
          moveAndUnset: moveAndUnset.length,
          unsetOnly: unsetOnly.length,
          alreadyMigrated: alreadyMigrated.length,
        },
        patches,
      },
      null,
      2,
    ),
  )
  console.log(`Preview: ${previewPath}\n`)

  const toApply = [...moveAndUnset, ...unsetOnly]
  if (toApply.length === 0) {
    console.log("Nothing to patch. Exiting.")
    return
  }

  if (dryRun) {
    console.log(`${mode} Would apply ${toApply.length} patches. Pass --confirm to execute.`)
    return
  }

  // --- Live write ---

  console.log(`Committing transaction for ${toApply.length} patches...`)
  const tx = client.transaction()

  for (const p of toApply) {
    if (p.action === "move-and-unset" && p.bestForValues) {
      tx.patch(p.parentId, (patch) => patch.set({ bestFor: p.bestForValues }))
      tx.patch(p.translationId, (patch) => patch.unset(["bestFor"]))
    } else if (p.action === "unset-only") {
      tx.patch(p.translationId, (patch) => patch.unset(["bestFor"]))
    }
  }

  const result = await tx.commit()
  console.log(`✅ Committed ${toApply.length} patches. Transaction: ${result.transactionId}`)

  // Transaction log
  const logPath = resolve(OUT_DIR, `bestfor-migration-log-${timestamp}.json`)
  writeFileSync(
    logPath,
    JSON.stringify(
      {
        runAt: new Date().toISOString(),
        dataset,
        transactionId: result.transactionId,
        patchCount: toApply.length,
      },
      null,
      2,
    ),
  )
  console.log(`Transaction log: ${logPath}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
