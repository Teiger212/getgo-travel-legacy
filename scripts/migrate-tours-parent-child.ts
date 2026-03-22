/**
 * Migrate tours from per-locale documents to parent + child (translation) structure.
 *
 * Usage:
 *   pnpm tsx scripts/migrate-tours-parent-child.ts              # dry-run (default)
 *   pnpm tsx scripts/migrate-tours-parent-child.ts --commit     # execute migration
 *   pnpm tsx scripts/migrate-tours-parent-child.ts --force      # skip unpublished draft check
 *
 * Before running --commit:
 *   pnpm exec sanity dataset export production backup-pre-migration.tar.gz
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { createClient } from "next-sanity"

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production"
const apiVersion = "2024-01-01"
const token = process.env.SANITY_API_TOKEN

if (!projectId) {
  console.error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
  process.exit(1)
}
if (!token) {
  console.error("Missing SANITY_API_TOKEN in .env.local (needs write access)")
  process.exit(1)
}

const client = createClient({ projectId, dataset, apiVersion, useCdn: false, token })

const shouldCommit = process.argv.includes("--commit")
const forceRun = process.argv.includes("--force")

// Fields that belong on the parent (structural, not translatable)
const STRUCTURAL_FIELDS = [
  "region",
  "destinations",
  "countries",
  "tourType",
  "durationDays",
  "price",
  "rating",
  "reviewCount",
  "featured",
  "groupSize",
  "mainImage",
  "gallery",
] as const

// Fields that belong on the child (translatable)
const TRANSLATABLE_FIELDS = [
  "name",
  "description",
  "duration",
  "badge",
  "priceNote",
  "highlights",
  "includes",
  "excludes",
  "itinerary",
  "seo",
] as const

interface OldTourDoc {
  _id: string
  _type: string
  slug: { current: string }
  language: string
  [key: string]: unknown
}

async function main() {
  console.log(`\nMigrate Tours: per-locale → parent + child`)
  console.log(`Mode: ${shouldCommit ? "COMMIT" : "DRY RUN"}`)
  console.log(`Dataset: ${dataset}\n`)

  // Step 1: Check for unpublished drafts
  if (!forceRun) {
    const drafts = await client.fetch<{ _id: string }[]>(
      `*[_type == "tour" && defined(language) && _id match "drafts.*"] { _id }`
    )
    if (drafts.length > 0) {
      console.error(`ERROR: Found ${drafts.length} unpublished tour draft(s):`)
      for (const d of drafts) console.error(`  - ${d._id}`)
      console.error(`\nPublish or discard these drafts before migrating, or use --force to skip this check.`)
      process.exit(1)
    }
    console.log("Draft check: no unpublished drafts found\n")
  }

  // Step 2: Fetch all published OLD-FORMAT tour docs (those with a language field).
  // This excludes already-migrated parent docs which have no language field.
  const allDocs = await client.fetch<OldTourDoc[]>(
    `*[_type == "tour" && defined(language) && !(_id match "drafts.*")] { ... }`
  )
  console.log(`Found ${allDocs.length} tour documents`)

  // Group by slug
  const bySlug = new Map<string, OldTourDoc[]>()
  for (const doc of allDocs) {
    const slug = doc.slug?.current
    if (!slug) {
      console.warn(`WARN: Doc ${doc._id} has no slug — skipping`)
      continue
    }
    const group = bySlug.get(slug) || []
    group.push(doc)
    bySlug.set(slug, group)
  }
  console.log(`Grouped into ${bySlug.size} unique slugs\n`)

  // Step 3: Build mutations
  const conflicts: string[] = []
  const mutations: Array<{ type: "createOrReplace" | "delete"; doc?: Record<string, unknown>; id?: string }> = []
  let parentCount = 0
  let childCount = 0
  let deleteCount = 0

  for (const [slug, docs] of bySlug) {
    // Use EN doc as source of truth; fallback to first
    const enDoc = docs.find((d) => d.language === "en") || docs[0]

    // Check for structural field conflicts across locales
    for (const field of STRUCTURAL_FIELDS) {
      const values = docs.map((d) => JSON.stringify(d[field]))
      const unique = [...new Set(values)]
      if (unique.length > 1) {
        conflicts.push(
          `CONFLICT: ${slug} → "${field}" differs across locales: ${docs.map((d) => `${d.language}=${JSON.stringify(d[field])}`).join(", ")}`
        )
      }
    }

    // Create parent doc
    const parentId = `tour-${slug}`
    const parentDoc: Record<string, unknown> = {
      _id: parentId,
      _type: "tour",
      slug: { _type: "slug", current: slug },
      internalName: enDoc.name as string,
    }
    for (const field of STRUCTURAL_FIELDS) {
      if (enDoc[field] !== undefined) {
        parentDoc[field] = enDoc[field]
      }
    }
    mutations.push({ type: "createOrReplace", doc: parentDoc })
    parentCount++

    // Create child docs for each locale
    for (const doc of docs) {
      const locale = doc.language || "en"
      const childId = `tour-${slug}-${locale}`
      const childDoc: Record<string, unknown> = {
        _id: childId,
        _type: "tourTranslation",
        tour: { _type: "reference", _ref: parentId },
        language: locale,
      }
      for (const field of TRANSLATABLE_FIELDS) {
        if (doc[field] !== undefined) {
          childDoc[field] = doc[field]
        }
      }
      mutations.push({ type: "createOrReplace", doc: childDoc })
      childCount++

      // Delete original doc
      mutations.push({ type: "delete", id: doc._id })
      deleteCount++

      // Also delete any draft variant
      const draftId = `drafts.${doc._id}`
      mutations.push({ type: "delete", id: draftId })
    }
  }

  // Report
  console.log("--- Mutation Summary ---")
  console.log(`  Parent docs to create:  ${parentCount}`)
  console.log(`  Child docs to create:   ${childCount}`)
  console.log(`  Old docs to delete:     ${deleteCount}`)
  console.log(`  Total mutations:        ${mutations.length}`)

  if (conflicts.length > 0) {
    console.log(`\n--- Conflicts (EN value used) ---`)
    for (const c of conflicts) console.log(`  ${c}`)
  } else {
    console.log(`\nNo structural field conflicts detected.`)
  }

  if (!shouldCommit) {
    console.log(`\nDRY RUN complete. Use --commit to execute.`)
    console.log(`Recommended: back up first with:`)
    console.log(`  pnpm exec sanity dataset export production backup-pre-migration.tar.gz`)
    return
  }

  // Step 4: Execute in three separate phases to avoid Sanity _type collision.
  // Sanity does not allow createOrReplace to change _type, even if a delete
  // for the same ID is in the same transaction. So we must fully delete old
  // docs before creating new ones.
  const deletes = mutations.filter((m) => m.type === "delete")
  const creates = mutations.filter((m) => m.type === "createOrReplace")

  const BATCH_SIZE = 200

  // Phase 1: Delete all old docs
  const deleteBatches = Math.ceil(deletes.length / BATCH_SIZE)
  console.log(`\nPhase 1: Deleting ${deletes.length} old docs (${deleteBatches} batch(es))...`)
  for (let i = 0; i < deleteBatches; i++) {
    const batch = deletes.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE)
    const tx = client.transaction()
    for (const mut of batch) tx.delete(mut.id!)
    const result = await tx.commit()
    console.log(`  Delete batch ${i + 1}/${deleteBatches}: committed (txn: ${result.transactionId})`)
  }

  // Phase 2: Create all parent + child docs
  const createBatches = Math.ceil(creates.length / BATCH_SIZE)
  console.log(`\nPhase 2: Creating ${creates.length} new docs (${createBatches} batch(es))...`)
  for (let i = 0; i < createBatches; i++) {
    const batch = creates.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE)
    const tx = client.transaction()
    for (const mut of batch) tx.createOrReplace(mut.doc as any)
    const result = await tx.commit()
    console.log(`  Create batch ${i + 1}/${createBatches}: committed (txn: ${result.transactionId})`)
  }

  console.log(`\nMigration complete!`)
  console.log(`Verify in Sanity Studio that parent tours and translations appear correctly.`)
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
