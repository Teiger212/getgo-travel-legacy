/**
 * Import VN translations for guides + blog posts.
 *
 * Reads scripts/output/rich-vi.json (per-span text translations) and the
 * ORIGINAL EN translation docs from Sanity (for body structure), produces
 * new ${type}Translation docs with VN content.
 *
 * Usage:
 *   pnpm exec tsx scripts/import-rich-translations.ts vi [--dry-run]
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { readFileSync } from "node:fs"
import { createClient } from "@sanity/client"

interface ViDoc {
  type: "guide" | "blogPost"
  parentId: string
  internalName: string
  title: string
  excerpt: string
  readTime?: string
  seo: { metaTitle: string; metaDescription: string }
  blocks: Array<{ blockKey: string; spanKey: string; text: string }>
  images: Array<{ blockKey: string; alt?: string; caption?: string }>
}

function applyTranslations(originalBody: any[], doc: ViDoc): any[] {
  const spanMap = new Map<string, string>()
  for (const b of doc.blocks) spanMap.set(`${b.blockKey}:${b.spanKey}`, b.text)
  const imageMap = new Map<string, { alt?: string; caption?: string }>()
  for (const img of doc.images) imageMap.set(img.blockKey, { alt: img.alt, caption: img.caption })

  return originalBody.map((node) => {
    if (node._type === "block" && Array.isArray(node.children)) {
      return {
        ...node,
        children: node.children.map((child: any) => {
          if (child._type === "span") {
            const t = spanMap.get(`${node._key}:${child._key}`)
            return t !== undefined ? { ...child, text: t } : child
          }
          return child
        }),
      }
    }
    if (node._type === "image") {
      const t = imageMap.get(node._key)
      if (!t) return node
      const updated = { ...node }
      if (t.alt !== undefined) updated.alt = t.alt
      if (t.caption !== undefined) updated.caption = t.caption
      return updated
    }
    if (node._type === "imageGallery" && Array.isArray(node.images)) {
      return {
        ...node,
        images: node.images.map((img: any) => {
          const t = imageMap.get(img._key)
          if (!t) return img
          const updated = { ...img }
          if (t.alt !== undefined) updated.alt = t.alt
          if (t.caption !== undefined) updated.caption = t.caption
          return updated
        }),
      }
    }
    return node
  })
}

async function main() {
  const language = process.argv[2] || "vi"
  const file = process.argv[3] || "scripts/output/rich-vi.json"
  const dryRun = process.argv.includes("--dry-run")

  if (!process.env.SANITY_API_TOKEN) throw new Error("SANITY_API_TOKEN required")
  const client = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
    apiVersion: "2024-01-01",
    token: process.env.SANITY_API_TOKEN,
    useCdn: false,
  })

  const { docs } = JSON.parse(readFileSync(file, "utf8")) as { docs: ViDoc[] }
  console.log(`Importing ${docs.length} ${language.toUpperCase()} translations${dryRun ? " (DRY RUN)" : ""}`)

  const tx = client.transaction()
  let created = 0
  let replaced = 0

  for (const d of docs) {
    const isGuide = d.type === "guide"
    const docType = isGuide ? "guideTranslation" : "blogPostTranslation"
    const parentField = isGuide ? "guide" : "blogPost"
    const slug = d.parentId.replace(/^(guide|blogPost)-/, "")
    const docId = `${docType}-${slug}-${language}`

    // Pull original EN body to use as structural template
    const en: any = await client.fetch(
      `*[_type==$docType && ${parentField}._ref==$parentId && language=="en"][0]{ body }`,
      { docType, parentId: d.parentId },
    )
    if (!en?.body) {
      console.warn(`No EN body found for ${d.parentId} — skipping`)
      continue
    }
    const translatedBody = applyTranslations(en.body, d)

    const doc: any = {
      _id: docId,
      _type: docType,
      [parentField]: { _type: "reference", _ref: d.parentId },
      language,
      title: d.title,
      excerpt: d.excerpt,
      body: translatedBody,
      seo: {
        metaTitle: d.seo.metaTitle || undefined,
        metaDescription: d.seo.metaDescription || undefined,
      },
    }
    if (!isGuide && d.readTime) doc.readTime = d.readTime

    const existing = await client.fetch(`*[_id==$id][0]{_id}`, { id: docId })
    if (existing) {
      tx.createOrReplace(doc)
      replaced++
    } else {
      tx.create(doc)
      created++
    }
  }

  console.log(`Plan: ${created} create, ${replaced} replace`)
  if (dryRun) {
    console.log("DRY RUN — no changes committed")
    return
  }
  const res = await tx.commit()
  console.log(`Committed transaction ${res.transactionId} with ${res.results.length} results`)
}
main().catch((e) => { console.error(e); process.exit(1) })
