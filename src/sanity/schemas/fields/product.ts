import { defineField } from "sanity"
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
 * rating → reviewCount → featured → price → isTopPick → media fields.
 * Each schema adds its own doc-specific fields (cruise: cruiseArea, launchYear,
 * cabinCount, durationNights; tour: countries, tourType, durationNights).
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
      name: "featured",
      title: "Featured",
      type: "boolean",
      group: "details",
      initialValue: false,
    }),
    defineField({
      name: "price",
      title: "Starting Price (USD)",
      type: "number",
      group: "details",
    }),
    defineField({
      name: "isTopPick",
      title: "Top Pick",
      type: "boolean",
      group: "details",
      description: "Surface this product as a highlighted top pick in listings.",
      initialValue: false,
    }),
    ...mediaFields,
  ]
}
