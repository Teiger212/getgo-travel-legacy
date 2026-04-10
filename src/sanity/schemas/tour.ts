import { defineArrayMember, defineField, defineType } from "sanity"
import { mediaFields } from "./fields/media"

export default defineType({
  name: "tour",
  title: "Tour",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "media", title: "Media" },
  ],
  fields: [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      group: "details",
      description:
        "For Studio identification only — not shown on the site. Translations have the localized tour name.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      group: "details",
      options: {
        source: "internalName",
        isUnique: async (slug, context) => {
          const { document, getClient } = context
          const client = getClient({ apiVersion: "2024-01-01" })
          const id = document?._id.replace(/^drafts\./, "")
          const count = await client.fetch(
            `count(*[_type == "tour" && slug.current == $slug && !(_id in [$id, $draftId])])`,
            { slug, id, draftId: `drafts.${id}` },
          )
          return count === 0
        },
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "regions",
      title: "Regions",
      type: "array",
      group: "details",
      of: [
        defineArrayMember({
          type: "string",
          options: {
            list: [
              { title: "Ha Long Bay", value: "halong" },
              { title: "Hanoi", value: "hanoi" },
              { title: "Sapa & Northwest", value: "sapa" },
              { title: "Ninh Binh", value: "ninhbinh" },
              { title: "Hue & Central", value: "hue" },
              { title: "Hoi An & Da Nang", value: "hoian" },
              { title: "Central Highlands", value: "centralHighlands" },
              { title: "Nha Trang & the South Coast", value: "southCoast" },
              { title: "Ho Chi Minh City", value: "hochiminh" },
              { title: "Mekong Delta", value: "mekong" },
              { title: "Cao Bang & the Northeast", value: "northeast" },
            ],
          },
        }),
      ],
      description: "Tourism regions for filtering (supports multi-region tours)",
    }),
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
      name: "durationDays",
      title: "Duration (Days)",
      type: "number",
      group: "details",
      description: "Numeric value for filtering/sorting",
    }),
    defineField({
      name: "price",
      title: "Starting Price (USD)",
      type: "number",
      group: "details",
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
      name: "isTopPick",
      title: "Top Pick",
      type: "boolean",
      group: "details",
      initialValue: false,
      description: "Display this tour as a 'Top Pick' for conversion strategy.",
    }),
    defineField({
      name: "topPickReason",
      title: "Top Pick Reason",
      type: "text",
      group: "details",
      description: "Short reason why this is a top pick (e.g., 'Best Value', 'Most Luxurious').",
      hidden: ({ document }) => !document?.isTopPick,
    }),
    defineField({
      name: "groupSize",
      title: "Group Size",
      type: "string",
      group: "details",
      description: 'e.g. "2-15 travelers"',
    }),
    ...mediaFields,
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
