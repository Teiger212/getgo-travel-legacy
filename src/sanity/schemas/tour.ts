import { defineArrayMember, defineField, defineType } from "sanity"
import { sharedProductFields } from "./fields/product"

export default defineType({
  name: "tour",
  title: "Tour",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "media", title: "Media" },
  ],
  fields: [
    ...sharedProductFields("tour"),
    defineField({
      name: "countries",
      title: "Countries",
      type: "array",
      group: "details",
      of: [defineArrayMember({ type: "string" })],
      description: 'e.g. ["Vietnam", "Cambodia"]',
    }),
    defineField({
      name: "tourType",
      title: "Tour Type",
      type: "string",
      group: "details",
      options: {
        list: [
          { title: "Private", value: "private" },
          { title: "Group", value: "group" },
          { title: "Family", value: "family" },
          { title: "Luxury", value: "luxury" },
          { title: "Adventure", value: "adventure" },
          { title: "Cultural", value: "cultural" },
        ],
      },
    }),
    defineField({
      name: "durationNights",
      title: "Duration (Nights)",
      type: "number",
      group: "details",
      description:
        "Optional: number of overnight stays on the tour. Used by the duration formatter for 'X Days / Y Nights' display. Null for day tours or where unknown.",
    }),
  ],
  preview: {
    select: {
      title: "internalName",
      subtitle: "slug.current",
      media: "mainImage",
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || "(untitled)",
        subtitle: subtitle ? `/${subtitle}` : "",
        media,
      }
    },
  },
})
