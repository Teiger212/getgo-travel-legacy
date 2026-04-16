import { defineArrayMember, defineField } from "sanity"
import { BADGE_OPTIONS } from "./badge"
import { BEST_FOR_OPTIONS } from "./best-for"
import { mediaFields } from "./media"
import { regionsField } from "./regions"
import { slugField } from "./slug"

/**
 * Shared parent-doc fields for cruise and tour schemas.
 * `docType` controls slug uniqueness check per document type.
 * `bestFor` lives on parent (not translation) — tag IDs are language-agnostic,
 * display strings resolved via bestFor_* i18n keys.
 */
export function sharedProductFields(docType: "cruise" | "tour") {
  return [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      group: "details",
      description:
        "For Studio identification only — not shown on the site. Translations have the localized name.",
      validation: (rule) => rule.required(),
    }),
    slugField(docType),
    regionsField,
    defineField({
      name: "durationDays",
      title: "Duration (Days)",
      type: "number",
      group: "details",
      description:
        "Canonical numeric trip length in days. Used for filtering and sorting. For cruises, derive as (durationNights ?? 0) + 1.",
      validation: (rule) => rule.required().min(1).max(90),
    }),
    defineField({
      name: "rating",
      title: "Rating",
      type: "number",
      group: "details",
      validation: (rule) => rule.min(0).max(5),
    }),
    defineField({
      name: "reviewCount",
      title: "Review Count",
      type: "number",
      group: "details",
    }),
    defineField({
      name: "isFeatured",
      title: "Featured",
      type: "boolean",
      group: "details",
      description:
        "Surface this product as an editorially featured pick. Featured products appear in the /explore featured sections and sort to the top of listing pages.",
      initialValue: false,
    }),
    defineField({
      name: "badge",
      title: "Badge",
      type: "string",
      group: "details",
      description:
        "Optional single editorial claim shown on the card image corner. Pick AT MOST ONE — the strongest claim wins. Language-agnostic ID; display comes from badge.* i18n keys.",
      options: {
        list: BADGE_OPTIONS,
      },
    }),
    defineField({
      name: "bestFor",
      title: "Best For",
      type: "array",
      group: "details",
      description:
        "Audience segment tags. Drives the Best For filter on listing pages and the card pills. Tag IDs are language-agnostic; display strings come from bestFor_* i18n keys.",
      of: [defineArrayMember({ type: "string" })],
      options: {
        list: BEST_FOR_OPTIONS,
      },
    }),
    defineField({
      name: "price",
      title: "Starting Price (USD)",
      type: "number",
      group: "details",
    }),
    ...mediaFields,
  ]
}
