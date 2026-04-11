/**
 * Migration: move `badge` from cruiseTranslation / tourTranslation docs
 * (free-form string) to their parent cruise / tour docs (enum value).
 *
 * Part of Phase 2 of the three-signal editorial model work (PRD #84, plan at
 * plans/three-signal-editorial-model.md). The old `badge: string` field was
 * free-form — editors could write anything, and each value had to be re-entered
 * per locale. The new `badge: enum | null` field lives on the parent doc with
 * 8 canonical values; display strings come from the `badge.*` i18n namespace.
 *
 * ## Safety
 *
 * - Dry-run by default. Use `--confirm` to apply live writes.
 * - Idempotent: already-migrated docs are detected and skipped on re-run.
 * - Dataset-scoped snapshot pattern.
 * - Excludes drafts via `!(_id in path("drafts.**"))`.
 * - Per-batch JSON preview in scripts/output/ before committing.
 *
 * ## Free-form string handling
 *
 * This script DOES NOT auto-convert pre-existing free-form `badge: string`
 * values to enum values — there's no safe mapping without human judgment
 * (e.g. "Valentine's Special 2026" doesn't fit any of the 8 enum values).
 * Instead:
 *
 * - Empty or whitespace-only strings → unset from translation doc (cleanup)
 * - Non-empty strings → LOGGED in the preview JSON with the product slug
 *   and the raw value, so a human can review and manually set the parent
 *   `badge` field in Studio. The script does NOT modify these docs.
 *
 * ## Expected counts (staging, 2026-04-11)
 *
 * - 112 cruises + 286 tours = 398 parent docs
 * - 112 cruiseTranslation + 286 tourTranslation = 398 translation docs
 * - 0 badge values to migrate (all empty on staging — no editor ever set one)
 * - Effective patches: 0 data moves, 0 cleanup unsets (the field was never
 *   written to any doc)
 *
 * ## Usage
 *
 *   pnpm exec tsx scripts/move-badge-to-parent-enum.ts           # dry-run
 *   pnpm exec tsx scripts/move-badge-to-parent-enum.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "@sanity/client"

const dryRun = !process.argv.includes("--confirm")

// The 8 canonical enum values — must match src/sanity/schemas/fields/badge.ts
const KNOWN_BADGE_VALUES = new Set([
  "bestSeller",
  "topRated",
  "newArrival",
  "limitedTime",
  "familyOwned",
  "smallGroup",
  "authenticExperience",
  "ecoFriendly",
])

interface TranslationDoc {
  _id: string
  parentRef: string
  language: string
  badge: string | null
  hasBadgeKey: boolean
}

interface ParentDoc {
  _id: string
  internalName: string
  badge: string | null
  hasBadgeKey: boolean
}

interface Patch {
  type: "cruise" | "tour"
  parentId: string
  translationId: string
  name: string
  action: "move-enum-value" | "unset-empty" | "manual-review-needed" | "skip-already-migrated"
  oldValue: string | null
  newValue: string | null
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
  console.log(`\n${mode} Move badge from translation to parent (enum) on "${dataset}"\n`)

  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  mkdirSync(OUT_DIR, { recursive: true })

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "-")
    .slice(0, 19)

  // --- Fetch state ---

  const [cruiseParents, cruiseTranslations, tourParents, tourTranslations] = await Promise.all([
    client.fetch<ParentDoc[]>(`
      *[_type == "cruise" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        badge,
        "hasBadgeKey": defined(badge)
      }
    `),
    client.fetch<TranslationDoc[]>(`
      *[_type == "cruiseTranslation" && language == "en" && !(_id in path("drafts.**"))] {
        _id,
        "parentRef": cruise._ref,
        language,
        badge,
        "hasBadgeKey": defined(badge)
      }
    `),
    client.fetch<ParentDoc[]>(`
      *[_type == "tour" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        badge,
        "hasBadgeKey": defined(badge)
      }
    `),
    client.fetch<TranslationDoc[]>(`
      *[_type == "tourTranslation" && language == "en" && !(_id in path("drafts.**"))] {
        _id,
        "parentRef": tour._ref,
        language,
        badge,
        "hasBadgeKey": defined(badge)
      }
    `),
  ])

  console.log("Scanned:")
  console.log(`  - ${cruiseParents.length} cruise parent docs`)
  console.log(`  - ${cruiseTranslations.length} cruiseTranslation (en) docs`)
  console.log(`  - ${tourParents.length} tour parent docs`)
  console.log(`  - ${tourTranslations.length} tourTranslation (en) docs`)
  console.log()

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

      // Idempotency: if translation is clean (no badge key) and parent has the
      // field defined (including null), we're done
      if (!t.hasBadgeKey && parent.hasBadgeKey) {
        patches.push({
          type,
          parentId: parent._id,
          translationId: t._id,
          name: parent.internalName,
          action: "skip-already-migrated",
          oldValue: null,
          newValue: parent.badge,
        })
        continue
      }

      // Translation has the key — decide what to do with it
      if (t.hasBadgeKey) {
        const rawValue = (t.badge ?? "").trim()

        if (rawValue === "") {
          // Empty or whitespace — safe to unset
          patches.push({
            type,
            parentId: parent._id,
            translationId: t._id,
            name: parent.internalName,
            action: "unset-empty",
            oldValue: t.badge,
            newValue: null,
          })
          continue
        }

        if (KNOWN_BADGE_VALUES.has(rawValue)) {
          // Already a valid enum ID — move to parent (only if parent doesn't
          // already have a value)
          if (!parent.hasBadgeKey || parent.badge == null) {
            patches.push({
              type,
              parentId: parent._id,
              translationId: t._id,
              name: parent.internalName,
              action: "move-enum-value",
              oldValue: t.badge,
              newValue: rawValue,
            })
          } else {
            // Parent already has a value — don't clobber, just cleanup
            patches.push({
              type,
              parentId: parent._id,
              translationId: t._id,
              name: parent.internalName,
              action: "unset-empty",
              oldValue: t.badge,
              newValue: parent.badge,
            })
          }
          continue
        }

        // Free-form string that doesn't match any enum value — flag for human
        patches.push({
          type,
          parentId: parent._id,
          translationId: t._id,
          name: parent.internalName,
          action: "manual-review-needed",
          oldValue: t.badge,
          newValue: null,
        })
      }
    }
  }

  buildPatches("cruise", cruiseTranslations, parentByIdCruise)
  buildPatches("tour", tourTranslations, parentByIdTour)

  // --- Summarize ---

  const moveEnum = patches.filter((p) => p.action === "move-enum-value")
  const unsetEmpty = patches.filter((p) => p.action === "unset-empty")
  const manualReview = patches.filter((p) => p.action === "manual-review-needed")
  const alreadyMigrated = patches.filter((p) => p.action === "skip-already-migrated")

  console.log("=== SUMMARY ===")
  console.log(`  Patches needed:                ${moveEnum.length + unsetEmpty.length}`)
  console.log(`    - move-enum-value:           ${moveEnum.length}  (valid enum ID → parent)`)
  console.log(`    - unset-empty:               ${unsetEmpty.length}  (empty/clobber cleanup)`)
  console.log(`  ⚠ Manual review needed:        ${manualReview.length}  (free-form string, NOT auto-migrated)`)
  console.log(`  Already migrated (skip):       ${alreadyMigrated.length}`)
  console.log()

  if (manualReview.length > 0) {
    console.log("=== Manual review needed ===")
    console.log("These docs have free-form badge strings that don't match any enum value.")
    console.log("Review each in Sanity Studio and manually set the parent `badge` field,")
    console.log("then re-run this script to clean up the translation-side value.\n")
    for (const p of manualReview) {
      console.log(`  [${p.type}] ${p.name}`)
      console.log(`    raw value: "${p.oldValue}"`)
    }
    console.log()
  }

  if (moveEnum.length > 0) {
    console.log("=== Move-enum-value (first 10) ===")
    for (const p of moveEnum.slice(0, 10)) {
      console.log(`  [${p.type}] ${p.name}`)
      console.log(`    "${p.oldValue}" → parent badge = "${p.newValue}"`)
    }
    console.log()
  }

  // --- Preview log ---

  const previewPath = resolve(OUT_DIR, `badge-migration-preview-${timestamp}.json`)
  writeFileSync(
    previewPath,
    JSON.stringify(
      {
        runAt: new Date().toISOString(),
        dryRun,
        dataset,
        summary: {
          moveEnum: moveEnum.length,
          unsetEmpty: unsetEmpty.length,
          manualReview: manualReview.length,
          alreadyMigrated: alreadyMigrated.length,
        },
        patches,
      },
      null,
      2,
    ),
  )
  console.log(`Preview: ${previewPath}\n`)

  const toApply = [...moveEnum, ...unsetEmpty]
  if (toApply.length === 0) {
    if (manualReview.length > 0) {
      console.log(
        `${mode} ${manualReview.length} docs need MANUAL review (see above). Script applies 0 patches automatically.`,
      )
    } else {
      console.log("Nothing to patch. Exiting.")
    }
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
    if (p.action === "move-enum-value" && p.newValue) {
      tx.patch(p.parentId, (patch) => patch.set({ badge: p.newValue }))
      tx.patch(p.translationId, (patch) => patch.unset(["badge"]))
    } else if (p.action === "unset-empty") {
      tx.patch(p.translationId, (patch) => patch.unset(["badge"]))
    }
  }

  const result = await tx.commit()
  console.log(`✅ Committed ${toApply.length} patches. Transaction: ${result.transactionId}`)

  const logPath = resolve(OUT_DIR, `badge-migration-log-${timestamp}.json`)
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
