import type { TypedObject } from "@portabletext/types"

export interface TocHeading {
  id: string
  text: string
  level: 2 | 3
}

interface PortableTextBlock extends TypedObject {
  _type: "block"
  _key?: string
  style?: string
  children?: Array<{ _type: string; text?: string }>
}

function isBlock(node: TypedObject): node is PortableTextBlock {
  return node._type === "block"
}

export function blockText(block: PortableTextBlock): string {
  return (block.children ?? [])
    .filter((c) => c._type === "span" && typeof c.text === "string")
    .map((c) => c.text)
    .join("")
    .trim()
}

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80)
}

export interface TocResult {
  headings: TocHeading[]
  /** Map from block `_key` → deduped heading id, for the renderer to inject. */
  idByKey: Record<string, string>
}

/**
 * Extract h2 and h3 headings from a Portable Text body in source order.
 * Slugs are deduplicated by appending -2, -3, etc. to repeats. Returns both
 * the flat heading list (for TOC nav) and a key→id map (for heading renderers).
 */
export function extractHeadings(value: TypedObject | TypedObject[] | null | undefined): TocResult {
  if (!value) return { headings: [], idByKey: {} }
  const blocks = Array.isArray(value) ? value : [value]
  const seen = new Map<string, number>()
  const headings: TocHeading[] = []
  const idByKey: Record<string, string> = {}

  for (const node of blocks) {
    if (!isBlock(node)) continue
    if (node.style !== "h2" && node.style !== "h3") continue
    const text = blockText(node)
    if (!text) continue
    const base = slugify(text) || "section"
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    const id = count === 0 ? base : `${base}-${count + 1}`
    headings.push({ id, text, level: node.style === "h2" ? 2 : 3 })
    if (node._key) idByKey[node._key] = id
  }

  return { headings, idByKey }
}
