import type { SlugValidationContext } from "sanity"
import { defineField } from "sanity"

/**
 * Factory returning the async `isUnique` closure used by cruise and tour slug
 * fields. Previously duplicated verbatim in both schemas — extracted here so
 * the two can never drift.
 */
export function uniqueSlugFor(type: "cruise" | "tour" | "guide") {
  return async (slug: string, context: SlugValidationContext) => {
    const { document, getClient } = context
    const client = getClient({ apiVersion: "2024-01-01" })
    const id = document?._id.replace(/^drafts\./, "")
    const count = await client.fetch(
      `count(*[_type == $type && slug.current == $slug && !(_id in [$id, $draftId])])`,
      { type, slug, id, draftId: `drafts.${id}` },
    )
    return count === 0
  }
}

/**
 * Shared slug field factory for cruise and tour parent documents.
 * Sources the slug from `internalName` and enforces uniqueness within the
 * given doc type via `uniqueSlugFor`.
 */
export function slugField(type: "cruise" | "tour" | "guide") {
  return defineField({
    name: "slug",
    title: "Slug",
    type: "slug",
    group: "details",
    description:
      "Phần URL của trang. Đổi sẽ phá liên kết SEO — báo Moti trước khi đổi. · URL segment for this page. Changing it breaks SEO — ping Moti before changing.",
    options: {
      source: "internalName",
      isUnique: uniqueSlugFor(type),
    },
    validation: (rule) => rule.required(),
  })
}
