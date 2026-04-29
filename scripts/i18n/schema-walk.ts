/**
 * Schema walker — auto-detects translatable fields from Sanity schemas at runtime.
 *
 * Source of truth: `src/sanity/schemas/index.ts` (schemaTypes array). By the time
 * defineType() runs, helpers like ...inclusionFields and ...seoFields are flat,
 * so a single tree walker handles every translation type uniformly.
 *
 * Translatable types: string, text, blockContent, array of string. Recurse for
 * array of object and top-level object. Skip the parent reference, language,
 * and slug fields.
 *
 * Returned shape:
 *   { path: "itinerary[].description", kind: "text" }
 */
// biome-ignore lint/suspicious/noExplicitAny: Sanity FieldDefinition discriminated union needs dynamic access
type AnyField = Record<string, any>

import { schemaTypes } from "../../src/sanity/schemas"

export interface TranslatableField {
  path: string
  kind: "string" | "text" | "blockContent" | "stringArray"
}

const SKIP_NAMES = new Set([
  "language",
  "slug",
  "tour",
  "cruise",
  "blogPost",
  "guide",
  "faqEntry",
  "teamMember",
  "testimonial",
])

function walk(fields: AnyField[], prefix = ""): TranslatableField[] {
  const out: TranslatableField[] = []
  for (const f of fields) {
    if (!f || typeof f !== "object") continue
    if (SKIP_NAMES.has(f.name)) continue
    const path = prefix ? `${prefix}.${f.name}` : f.name

    if (f.type === "string") {
      out.push({ path, kind: "string" })
    } else if (f.type === "text") {
      out.push({ path, kind: "text" })
    } else if (f.type === "blockContent") {
      out.push({ path, kind: "blockContent" })
    } else if (f.type === "array") {
      const member = (f.of as AnyField[] | undefined)?.[0]
      if (!member) continue
      if (member.type === "string") {
        out.push({ path: `${path}[]`, kind: "stringArray" })
      } else if (member.type === "object" && Array.isArray(member.fields)) {
        out.push(...walk(member.fields as AnyField[], `${path}[]`))
      }
    } else if (f.type === "object" && Array.isArray(f.fields)) {
      out.push(...walk(f.fields as AnyField[], path))
    }
  }
  return out
}

export function getTranslatableFields(typeName: string): TranslatableField[] {
  const def = (schemaTypes as AnyField[]).find((t) => t?.name === typeName)
  if (!def) {
    throw new Error(`schema-walk: unknown type "${typeName}"`)
  }
  if (!Array.isArray(def.fields)) {
    throw new Error(`schema-walk: type "${typeName}" has no fields[]`)
  }
  return walk(def.fields as AnyField[])
}

/** Resolve the parent-reference field name for a given translation type. */
export function getParentRefFieldName(typeName: string): string {
  switch (typeName) {
    case "tourTranslation":
      return "tour"
    case "cruiseTranslation":
      return "cruise"
    case "blogPostTranslation":
      return "blogPost"
    case "guideTranslation":
      return "guide"
    case "faqEntryTranslation":
      return "faqEntry"
    case "teamMemberTranslation":
      return "teamMember"
    case "testimonialTranslation":
      return "testimonial"
    default:
      throw new Error(`schema-walk: no parent ref mapping for "${typeName}"`)
  }
}

/** Resolve the docType key (e.g. "tour") for a translation type, used in CLI flags / output paths. */
export function getDocTypeKey(typeName: string): string {
  switch (typeName) {
    case "tourTranslation":
      return "tour"
    case "cruiseTranslation":
      return "cruise"
    case "blogPostTranslation":
      return "blogPost"
    case "guideTranslation":
      return "guide"
    case "faqEntryTranslation":
      return "faqEntry"
    case "teamMemberTranslation":
      return "teamMember"
    case "testimonialTranslation":
      return "testimonial"
    default:
      throw new Error(`schema-walk: no docType key for "${typeName}"`)
  }
}

/** Map a CLI --type value (e.g. "tour") back to the translation schema name (e.g. "tourTranslation"). */
export function getTranslationTypeName(docTypeKey: string): string {
  const map: Record<string, string> = {
    tour: "tourTranslation",
    cruise: "cruiseTranslation",
    blogPost: "blogPostTranslation",
    guide: "guideTranslation",
    faqEntry: "faqEntryTranslation",
    teamMember: "teamMemberTranslation",
    testimonial: "testimonialTranslation",
  }
  const t = map[docTypeKey]
  if (!t) {
    throw new Error(
      `schema-walk: unknown docType "${docTypeKey}". Valid: ${Object.keys(map).join(", ")}`,
    )
  }
  return t
}

export const IN_SCOPE_DOC_TYPES = [
  "tour",
  "cruise",
  "blogPost",
  "guide",
  "faqEntry",
  "teamMember",
  "testimonial",
] as const
