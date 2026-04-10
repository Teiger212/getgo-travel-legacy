/**
 * One-shot data migration for the `isFeatured` rename + `isTopPick` removal.
 *
 * Context: during the cruise/tour shape refactor (branch
 * `refactor/cruise-tour-shape-alignment`, PR #82), two schema changes land on
 * the cruise and tour parent docs:
 *
 *   1. `featured` → `isFeatured` (boolean naming convention). Only cruise
 *      and tour are touched — blog, testimonial, and externalReview keep
 *      the existing `featured` field name.
 *
 *   2. `isTopPick` field dropped entirely. The field was re-introduced
 *      earlier this branch via `sharedProductFields` but never had any UI
 *      consumer. Collapses the two parallel editorial booleans back to one.
 *
 * This script runs both operations in a single pass, so Sanity ends up
 * clean after one execution. Dry-run default; --confirm for live.
 *
 * Scope per type (staging, 2026-04-11):
 *   - cruise: 5 docs have `featured` defined (need rename), 112 have `isTopPick`
 *   - tour:   4 docs have `featured` defined (need rename), 286 have `isTopPick`
 *   - Total patches: ~427 (well under the 1000-op transaction limit)
 *
 * Idempotent: each doc is checked for current state, already-migrated docs
 * are skipped. Safe to re-run after partial failure.
 *
 * Usage:
 *   pnpm exec tsx scripts/rename-featured-and-unset-isTopPick.ts           # dry-run
 *   pnpm exec tsx scripts/rename-featured-and-unset-isTopPick.ts --confirm # live write
 */
import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })

import { mkdirSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { createClient } from "@sanity/client"

interface DocState {
  _id: string
  internalName?: string
  name?: string
  hasFeatured: boolean
  featured: boolean | null
  hasIsTopPick: boolean
}

interface Patch {
  docId: string
  name: string
  type: "cruise" | "tour"
  actions: string[]
}

const dryRun = !process.argv.includes("--confirm")

async function main() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
  const token = process.env.SANITY_API_TOKEN

  if (!projectId || !token) {
    console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID or SANITY_API_TOKEN in .env.local")
    process.exit(1)
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2024-01-01",
    useCdn: false,
    token,
  })

  const mode = dryRun ? "[DRY RUN]" : "[LIVE]"
  console.log(`\n${mode} Rename featured→isFeatured + unset isTopPick on "${dataset}"\n`)

  // Fetch current state for cruise + tour parent docs (exclude drafts).
  // GROQ `defined()` distinguishes "field absent" from "field set to null".
  const [cruises, tours] = await Promise.all([
    client.fetch<DocState[]>(`
      *[_type == "cruise" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        "hasFeatured": defined(featured),
        featured,
        "hasIsTopPick": defined(isTopPick)
      }
    `),
    client.fetch<DocState[]>(`
      *[_type == "tour" && !(_id in path("drafts.**"))] {
        _id,
        internalName,
        "hasFeatured": defined(featured),
        featured,
        "hasIsTopPick": defined(isTopPick)
      }
    `),
  ])

  console.log(`Scanned: ${cruises.length} cruises + ${tours.length} tours\n`)

  const patches: Patch[] = []
  let skipped = 0

  function buildPatch(doc: DocState, type: "cruise" | "tour") {
    const actions: string[] = []
    if (doc.hasFeatured) actions.push(`rename featured(${doc.featured}) → isFeatured`)
    if (doc.hasIsTopPick) actions.push("unset isTopPick")

    if (actions.length === 0) {
      skipped++
      return
    }

    patches.push({
      docId: doc._id,
      name: doc.internalName ?? "(unknown)",
      type,
      actions,
    })
  }

  for (const c of cruises) buildPatch(c, "cruise")
  for (const t of tours) buildPatch(t, "tour")

  const renameCount = patches.filter((p) =>
    p.actions.some((a) => a.startsWith("rename")),
  ).length
  const unsetCount = patches.filter((p) => p.actions.includes("unset isTopPick")).length

  console.log(`=== SUMMARY ===`)
  console.log(`  Docs needing patches: ${patches.length}`)
  console.log(`    - rename featured → isFeatured: ${renameCount}`)
  console.log(`    - unset isTopPick:              ${unsetCount}`)
  console.log(`  Docs skipped (already clean):     ${skipped}`)
  console.log()

  if (renameCount > 0) {
    console.log("=== Renames (first 10) ===")
    for (const p of patches
      .filter((x) => x.actions.some((a) => a.startsWith("rename")))
      .slice(0, 10)) {
      console.log(`  [${p.type}] ${p.name}`)
      console.log(`    ${p.actions.join(", ")}`)
    }
    console.log()
  }

  const OUT_DIR = resolve(process.cwd(), "scripts/output")
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "-")
    .slice(0, 19)
  const LOG_PATH = resolve(OUT_DIR, `rename-featured-unset-isTopPick-${timestamp}.json`)
  mkdirSync(OUT_DIR, { recursive: true })
  writeFileSync(
    LOG_PATH,
    JSON.stringify(
      { runAt: new Date().toISOString(), dryRun, dataset, patches, skipped },
      null,
      2,
    ),
  )
  console.log(`Full log: ${LOG_PATH}\n`)

  if (patches.length === 0) {
    console.log("Nothing to patch. Exiting.")
    return
  }

  if (dryRun) {
    console.log(`${mode} Would patch ${patches.length} docs. Pass --confirm to apply.`)
    return
  }

  console.log(`Committing transaction for ${patches.length} patches...`)
  const tx = client.transaction()

  // Rebuild the set/unset operations from the collected state. We reference
  // the original docs (cruises/tours arrays) by _id so we can safely access
  // the `featured` value to copy into `isFeatured`.
  const byId = new Map<string, DocState>()
  for (const c of cruises) byId.set(c._id, c)
  for (const t of tours) byId.set(t._id, t)

  for (const p of patches) {
    const doc = byId.get(p.docId)
    if (!doc) continue

    tx.patch(p.docId, (patch) => {
      const set: Record<string, unknown> = {}
      const unset: string[] = []

      if (doc.hasFeatured) {
        set.isFeatured = doc.featured ?? false
        unset.push("featured")
      }
      if (doc.hasIsTopPick) {
        unset.push("isTopPick")
      }

      let chain = Object.keys(set).length > 0 ? patch.set(set) : patch
      if (unset.length > 0) chain = chain.unset(unset)
      return chain
    })
  }

  const result = await tx.commit()
  console.log(
    `✅ Patched ${patches.length} docs. Transaction: ${result.transactionId}`,
  )
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
