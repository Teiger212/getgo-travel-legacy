/**
 * Export EN guide + blog post content for translation.
 *
 * Produces a translation-ready JSON shape:
 * {
 *   docs: [{
 *     type, parentId, language: "en", title, excerpt, readTime?, seo: {metaTitle, metaDescription},
 *     blocks: [{ key, text, marks?: array, style? }],   // each translatable text span
 *     images: [{ key, alt, caption }],
 *   }]
 * }
 *
 * Block structure is preserved — only text spans are listed for translation.
 * The original PortableText is also embedded as `_originalBody` so the import
 * step can re-merge translations.
 */
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })
import { writeFileSync, mkdirSync } from "node:fs"
import { createClient } from "@sanity/client"

interface Span {
  _key: string
  _type: "span"
  text: string
  marks?: string[]
}

interface Block {
  _key: string
  _type: "block"
  style?: string
  children: Span[]
  markDefs?: any[]
  listItem?: string
}

interface ImageBlock {
  _key: string
  _type: "image"
  alt?: string
  caption?: string
}

type BodyNode = Block | ImageBlock | { _key: string; _type: string; [k: string]: any }

function extractStrings(body: BodyNode[] | undefined) {
  const blocks: Array<{ blockKey: string; spanKey: string; text: string }> = []
  const images: Array<{ blockKey: string; alt?: string; caption?: string }> = []
  if (!Array.isArray(body)) return { blocks, images }
  for (const node of body) {
    if (node._type === "block" && Array.isArray((node as Block).children)) {
      for (const child of (node as Block).children) {
        if (child._type === "span" && typeof child.text === "string" && child.text.trim()) {
          blocks.push({ blockKey: node._key, spanKey: child._key, text: child.text })
        }
      }
    } else if (node._type === "image") {
      const img = node as ImageBlock
      if (img.alt || img.caption) {
        images.push({ blockKey: node._key, alt: img.alt, caption: img.caption })
      }
    } else if (node._type === "imageGallery" && Array.isArray((node as any).images)) {
      for (const img of (node as any).images as ImageBlock[]) {
        if (img.alt || img.caption) {
          images.push({ blockKey: img._key, alt: img.alt, caption: img.caption })
        }
      }
    }
  }
  return { blocks, images }
}

async function main() {
  const client = createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
    apiVersion: "2024-01-01",
    token: process.env.SANITY_API_TOKEN,
    useCdn: false,
  })

  const guides = await client.fetch(
    `*[_type=="guideTranslation" && language=="en"]{
      _id, "parentId": guide._ref, "internalName": guide->internalName,
      title, excerpt, body, seo
    } | order(_id asc)`,
  )
  const posts = await client.fetch(
    `*[_type=="blogPostTranslation" && language=="en"]{
      _id, "parentId": blogPost._ref, "internalName": blogPost->internalName,
      title, excerpt, body, readTime, seo
    } | order(_id asc)`,
  )

  function toEntry(d: any, type: "guide" | "blogPost") {
    const { blocks, images } = extractStrings(d.body)
    return {
      type,
      parentId: d.parentId,
      internalName: d.internalName,
      title: d.title ?? "",
      excerpt: d.excerpt ?? "",
      readTime: d.readTime ?? undefined,
      seo: {
        metaTitle: d.seo?.metaTitle ?? "",
        metaDescription: d.seo?.metaDescription ?? "",
      },
      blocks,
      images,
      _originalBody: d.body ?? [],
    }
  }

  const out = {
    docs: [
      ...guides.map((g: any) => toEntry(g, "guide")),
      ...posts.map((p: any) => toEntry(p, "blogPost")),
    ],
  }

  mkdirSync("scripts/output", { recursive: true })
  writeFileSync("scripts/output/rich-en.json", JSON.stringify(out, null, 2))

  let totalBlocks = 0
  let totalImages = 0
  for (const d of out.docs) {
    totalBlocks += d.blocks.length
    totalImages += d.images.length
  }
  console.log(
    `Exported ${out.docs.length} docs (${guides.length} guides + ${posts.length} blog posts)`,
  )
  console.log(`Total translatable: ${totalBlocks} text spans, ${totalImages} image alt/caption pairs`)
  console.log(`File: scripts/output/rich-en.json`)
}
main().catch((e) => { console.error(e); process.exit(1) })
