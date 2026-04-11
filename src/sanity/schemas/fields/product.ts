import { defineArrayMember, defineField } from "sanity"
import { BADGE_OPTIONS } from "./badge"
import { BEST_FOR_OPTIONS } from "./best-for"
import { mediaFields } from "./media"
import { regionsField } from "./regions"
import { slugField } from "./slug"

/**
 * Shared parent-doc fields for cruise and tour schemas.
 *
 * Previously these 9 fields were copy-pasted verbatim between cruise.ts and
 * tour.ts. Extracting them here means future shared fields (e.g. `archived`,
 * `popularity`) have one obvious home and the two doc types can never drift.
 *
 * The factory signature takes `docType` so the slug's uniqueness check targets
 * the right document type; all other fields are identical between cruise and
 * tour.
 *
 * Field order in Studio: internalName → slug → regions → durationDays →
 * rating → reviewCount → isFeatured → badge → bestFor → price → media fields.
 * Each schema adds its own doc-specific fields (cruise: cruiseArea, launchYear,
 * cabinCount, durationNights; tour: countries, tourType, durationNights).
 *
 * `bestFor` lives on the parent (not the translation doc) because the tag IDs
 * (`"couples"`, `"luxury"`) are language-agnostic metadata — display strings
 * are resolved at render time via `bestFor_*` i18n keys. Keeping the array on
 * the parent means tagging 400 products isn't a 5x-per-locale chore as more
 * languages are added.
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
