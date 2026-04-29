/**
 * Portable Text walker — extract translatable strings from a blockContent array
 * and apply translated strings back, preserving structure.
 *
 * Handled member types (matches src/sanity/schemas/block-content.ts):
 *   - block         (children spans → translate `text`, preserve `_key`/`_type`/`marks`/`markDefs`)
 *   - image         (translate `alt` + `caption`)
 *   - youtube       (translate `title`)
 *   - imageGallery  (recurse into `images[].alt` + `images[].caption`)
 *
 * NOTE — known v1 limitation (RESEARCH §2 / Pitfall #5):
 *   Spans split by inline marks are translated independently. For en→ja/ko this
 *   can cause minor word-order shifts inside a bolded sub-phrase. Out of scope
 *   for v1; document and live with it. To remediate later, merge adjacent spans
 *   with identical/empty marks before translating, then split back proportionally.
 *
 * Other invariants:
 *   - markDefs[] href values are URLs and never translated (the walker only touches children[].text).
 *   - Empty spans (text === "") are skipped.
 *   - applyStrings uses structuredClone to preserve _key on every block + span.
 */

// biome-ignore lint/suspicious/noExplicitAny: Portable Text member shape varies across schemas
export type PtBlock = { _type: string; _key?: string; [k: string]: any }

export interface ExtractedString {
  id: string
  text: string
}

export function extractStrings(blocks: unknown): ExtractedString[] {
  const out: ExtractedString[] = []
  if (!Array.isArray(blocks)) return out

  for (const raw of blocks as PtBlock[]) {
    if (!raw || typeof raw !== "object") continue
    const blockKey = raw._key ?? ""
    if (!blockKey) continue

    if (raw._type === "block" && Array.isArray(raw.children)) {
      for (const child of raw.children as PtBlock[]) {
        if (!child || child._type !== "span") continue
        const text = child.text
        if (typeof text !== "string" || text === "") continue
        const childKey = child._key ?? ""
        if (!childKey) continue
        out.push({ id: `${blockKey}/${childKey}`, text })
      }
      continue
    }

    if (raw._type === "image") {
      if (typeof raw.alt === "string" && raw.alt !== "") {
        out.push({ id: `${blockKey}/alt`, text: raw.alt })
      }
      if (typeof raw.caption === "string" && raw.caption !== "") {
        out.push({ id: `${blockKey}/caption`, text: raw.caption })
      }
      continue
    }

    if (raw._type === "youtube") {
      if (typeof raw.title === "string" && raw.title !== "") {
        out.push({ id: `${blockKey}/title`, text: raw.title })
      }
      continue
    }

    if (raw._type === "imageGallery" && Array.isArray(raw.images)) {
      for (let i = 0; i < raw.images.length; i++) {
        const img = raw.images[i] as PtBlock | undefined
        if (!img || typeof img !== "object") continue
        if (typeof img.alt === "string" && img.alt !== "") {
          out.push({ id: `${blockKey}/images[${i}]/alt`, text: img.alt })
        }
        if (typeof img.caption === "string" && img.caption !== "") {
          out.push({ id: `${blockKey}/images[${i}]/caption`, text: img.caption })
        }
      }
    }
  }

  return out
}

export function applyStrings(blocks: unknown, translatedById: Map<string, string>): PtBlock[] {
  if (!Array.isArray(blocks)) return []
  const next = structuredClone(blocks) as PtBlock[]

  for (const block of next) {
    if (!block || typeof block !== "object") continue
    const blockKey = block._key ?? ""
    if (!blockKey) continue

    if (block._type === "block" && Array.isArray(block.children)) {
      for (const child of block.children as PtBlock[]) {
        if (!child || child._type !== "span") continue
        if (typeof child.text !== "string" || child.text === "") continue
        const childKey = child._key ?? ""
        if (!childKey) continue
        const id = `${blockKey}/${childKey}`
        const translated = translatedById.get(id)
        if (typeof translated === "string") {
          child.text = translated
        }
      }
      continue
    }

    if (block._type === "image") {
      const altId = `${blockKey}/alt`
      const captionId = `${blockKey}/caption`
      if (translatedById.has(altId)) block.alt = translatedById.get(altId)
      if (translatedById.has(captionId)) block.caption = translatedById.get(captionId)
      continue
    }

    if (block._type === "youtube") {
      const titleId = `${blockKey}/title`
      if (translatedById.has(titleId)) block.title = translatedById.get(titleId)
      continue
    }

    if (block._type === "imageGallery" && Array.isArray(block.images)) {
      for (let i = 0; i < block.images.length; i++) {
        const img = block.images[i] as PtBlock | undefined
        if (!img) continue
        const altId = `${blockKey}/images[${i}]/alt`
        const captionId = `${blockKey}/images[${i}]/caption`
        if (translatedById.has(altId)) img.alt = translatedById.get(altId)
        if (translatedById.has(captionId)) img.caption = translatedById.get(captionId)
      }
    }
  }

  return next
}
