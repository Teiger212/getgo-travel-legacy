/**
 * Migrate cruise, teamMember, and testimonial from per-locale docs to parent+child.
 *
 * Usage:
 *   pnpm tsx scripts/migrate-remaining-parent-child.ts              # dry-run (default)
 *   pnpm tsx scripts/migrate-remaining-parent-child.ts --commit     # execute migration
 *   pnpm tsx scripts/migrate-remaining-parent-child.ts --force      # skip unpublished draft check
 *
 * Before running --commit:
 *   pnpm exec sanity dataset export production backup-pre-remaining-migration.tar.gz --project-id d5dxb0ck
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

interface TypeConfig {
  oldType: string
  childType: string
  parentRefField: string
  structuralFields: string[]
  translatableFields: string[]
  groupBy: "slug" | "name"
  parentIdPrefix: string
}

const TYPES: TypeConfig[] = [
  {
    oldType: "cruise",
    childType: "cruiseTranslation",
    parentRefField: "cruise",
    structuralFields: ["slug", "mainImage", "gallery", "launchYear", "cabinCount", "rating", "reviewCount", "featured", "price", "location"],
    translatableFields: ["name", "description", "duration", "badge", "guests", "fullDescription", "itinerary", "cabinTypes", "bookingFeatures", "seo"],
    groupBy: "slug",
    parentIdPrefix: "cruise",
  },
  {
    oldType: "teamMember",
    childType: "teamMemberTranslation",
    parentRefField: "teamMember",
    structuralFields: ["photo", "order"],
    translatableFields: ["name", "role", "bio"],
    groupBy: "name",
    parentIdPrefix: "teamMember",
  },
  {
    oldType: "testimonial",
    childType: "testimonialTranslation",
    parentRefField: "testimonial",
    structuralFields: ["location", "rating", "featured", "order"],
    translatableFields: ["name", "text"],
    groupBy: "name",
    parentIdPrefix: "testimonial",
  },
]

function sanitizeId(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
}

interface OldDoc {
  _id: string
  _type: string
  slug?: { current: string }
  language: string
  name?: string
  [key: string]: unknown
}

interface Mutation {
  type: "createOrReplace" | "delete"
  doc?: Record<string, unknown>
  id?: string
}

async function main() {
  console.log(`\nMigrate Remaining Types: per-locale → parent + child`)
  console.log(`Mode: ${shouldCommit ? "COMMIT" : "DRY RUN"}`)
  console.log(`Dataset: ${dataset}\n`)

  const allDeletes: Mutation[] = []
  const allCreates: Mutation[] = []

  for (const config of TYPES) {
    console.log(`\n--- ${config.oldType} ---\n`)

    // Check for drafts
    if (!forceRun) {
      const drafts = await client.fetch<{ _id: string }[]>(
        `*[_type == "${config.oldType}" && defined(language) && _id match "drafts.*"] { _id }`
      )
      if (drafts.length > 0) {
        console.error(`ERROR: Found ${drafts.length} unpublished ${config.oldType} draft(s). Use --force to skip.`)
        for (const d of drafts) console.error(`  - ${d._id}`)
        process.exit(1)
      }
    }

    // Fetch old-format docs (those with language field)
    const allDocs = await client.fetch<OldDoc[]>(
      `*[_type == "${config.oldType}" && defined(language) && !(_id match "drafts.*")] { ... }`
    )
    console.log(`Found ${allDocs.length} old-format documents`)

    if (allDocs.length === 0) {
      console.log(`No documents to migrate — skipping`)
      continue
    }

    // Group docs
    const groups = new Map<string, OldDoc[]>()
    for (const doc of allDocs) {
      let key: string
      if (config.groupBy === "slug") {
        key = doc.slug?.current || ""
        if (!key) {
          console.warn(`WARN: Doc ${doc._id} has no slug — skipping`)
          continue
        }
      } else {
        // Group by EN name, falling back to any name
        const enDoc = allDocs.find((d) => d.language === "en" && d.name === doc.name)
        key = (doc.name as string) || ""
        if (!key) {
          console.warn(`WARN: Doc ${doc._id} has no name — skipping`)
          continue
        }
      }
      const group = groups.get(key) || []
      group.push(doc)
      groups.set(key, group)
    }

    // Deduplicate groups for name-based grouping (same person across locales)
    // Group by EN name — find matching sets
    if (config.groupBy === "name") {
      const regrouped = new Map<string, OldDoc[]>()
      const processed = new Set<string>()

      // Find EN docs first as anchors
      const enDocs = allDocs.filter((d) => d.language === "en")
      for (const enDoc of enDocs) {
        const enName = enDoc.name as string
        if (!enName || processed.has(enDoc._id)) continue

        // Find all locale variants that share the same structural fields
        const group: OldDoc[] = [enDoc]
        processed.add(enDoc._id)

        for (const doc of allDocs) {
          if (processed.has(doc._id) || doc.language === "en") continue
          // Match by structural field similarity
          const structMatch = config.structuralFields.every((f) => {
            if (f === "slug") return doc.slug?.current === enDoc.slug?.current
            return JSON.stringify(doc[f]) === JSON.stringify(enDoc[f])
          })
          if (structMatch) {
            group.push(doc)
            processed.add(doc._id)
          }
        }

        regrouped.set(enName, group)
      }

      // Add any orphaned non-EN docs
      for (const doc of allDocs) {
        if (!processed.has(doc._id)) {
          const name = doc.name as string || `unknown-${doc._id}`
          const group = regrouped.get(name) || []
          group.push(doc)
          regrouped.set(name, group)
          processed.add(doc._id)
        }
      }

      groups.clear()
      for (const [key, docs] of regrouped) groups.set(key, docs)
    }

    console.log(`Grouped into ${groups.size} unique entries`)

    // Check for ID collisions
    const parentIds = new Set<string>()
    const conflicts: string[] = []
    let parentCount = 0
    let childCount = 0

    for (const [key, docs] of groups) {
      const enDoc = docs.find((d) => d.language === "en") || docs[0]
      const idSuffix = config.groupBy === "slug" ? key : sanitizeId(enDoc.name as string || key)
      const parentId = `${config.parentIdPrefix}-${idSuffix}`

      if (parentIds.has(parentId)) {
        console.error(`ERROR: Parent ID collision: ${parentId} (from "${key}"). Aborting.`)
        process.exit(1)
      }
      parentIds.add(parentId)

      // Check structural field conflicts
      for (const field of config.structuralFields) {
        const values = docs.map((d) => JSON.stringify(d[field]))
        const unique = [...new Set(values)]
        if (unique.length > 1) {
          conflicts.push(`${config.oldType}/${key} → "${field}" differs: ${docs.map((d) => `${d.language}=${JSON.stringify(d[field])}`).join(", ")}`)
        }
      }

      // Build parent doc
      const parentDoc: Record<string, unknown> = {
        _id: parentId,
        _type: config.oldType,
        internalName: enDoc.name as string,
      }
      if (config.groupBy === "slug") {
        parentDoc.slug = { _type: "slug", current: key }
      }
      for (const field of config.structuralFields) {
        if (field === "slug") continue // already handled
        if (enDoc[field] !== undefined) parentDoc[field] = enDoc[field]
      }
      allCreates.push({ type: "createOrReplace", doc: parentDoc })
      parentCount++

      // Build child docs
      for (const doc of docs) {
        const locale = doc.language || "en"
        const childId = `${parentId}-${locale}`
        const childDoc: Record<string, unknown> = {
          _id: childId,
          _type: config.childType,
          [config.parentRefField]: { _type: "reference", _ref: parentId },
          language: locale,
        }
        for (const field of config.translatableFields) {
          if (doc[field] !== undefined) childDoc[field] = doc[field]
        }
        allCreates.push({ type: "createOrReplace", doc: childDoc })
        childCount++

        // Delete original
        allDeletes.push({ type: "delete", id: doc._id })
        allDeletes.push({ type: "delete", id: `drafts.${doc._id}` })
      }
    }

    console.log(`  Parents: ${parentCount}, Children: ${childCount}`)

    if (conflicts.length > 0) {
      console.log(`  Conflicts (EN value used):`)
      for (const c of conflicts) console.log(`    ${c}`)
    }
  }

  const totalMutations = allDeletes.length + allCreates.length
  console.log(`\n--- Total ---`)
  console.log(`  Deletes: ${allDeletes.length}`)
  console.log(`  Creates: ${allCreates.length}`)
  console.log(`  Total:   ${totalMutations}`)

  if (!shouldCommit) {
    console.log(`\nDRY RUN complete. Use --commit to execute.`)
    return
  }

  // Execute: deletes first, then creates (separate transactions to avoid _type collision)
  const BATCH_SIZE = 200

  const deleteBatches = Math.ceil(allDeletes.length / BATCH_SIZE)
  console.log(`\nPhase 1: Deleting ${allDeletes.length} old docs (${deleteBatches} batch(es))...`)
  for (let i = 0; i < deleteBatches; i++) {
    const batch = allDeletes.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE)
    const tx = client.transaction()
    for (const mut of batch) tx.delete(mut.id!)
    const result = await tx.commit()
    console.log(`  Delete batch ${i + 1}/${deleteBatches}: committed (txn: ${result.transactionId})`)
  }

  const createBatches = Math.ceil(allCreates.length / BATCH_SIZE)
  console.log(`\nPhase 2: Creating ${allCreates.length} new docs (${createBatches} batch(es))...`)
  for (let i = 0; i < createBatches; i++) {
    const batch = allCreates.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE)
    const tx = client.transaction()
    for (const mut of batch) tx.createOrReplace(mut.doc as any)
    const result = await tx.commit()
    console.log(`  Create batch ${i + 1}/${createBatches}: committed (txn: ${result.transactionId})`)
  }

  console.log(`\nMigration complete!`)
}

main().catch((err) => {
  console.error("Fatal error:", err)
  process.exit(1)
})
