import { defineArrayMember, defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

export default defineType({
  name: "tour",
  title: "Tour",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "content", title: "Content" },
    { name: "pricing", title: "Pricing" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    languageField,
    defineField({
      name: "name",
      title: "Tour Name",
      type: "string",
      group: "details",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      group: "details",
      options: {
        source: "name",
        isUnique: async (slug, context) => {
          const { document, getClient } = context
          const client = getClient({ apiVersion: "2024-01-01" })
          const id = document?._id.replace(/^drafts\./, "")
          const language = document?.language || "en"
          const count = await client.fetch(
            `count(*[_type == "tour" && slug.current == $slug && language == $language && !(_id in [$id, $draftId])])`,
            { slug, language, id, draftId: `drafts.${id}` },
          )
          return count === 0
        },
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "mainImage",
      title: "Main Image",
      type: "image",
      group: "details",
      options: { hotspot: true },
    }),
    defineField({
      name: "gallery",
      title: "Gallery",
      type: "array",
      group: "details",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
        }),
      ],
    }),
    defineField({
      name: "duration",
      title: "Duration",
      type: "string",
      group: "details",
      description: 'e.g. "15 Days / 14 Nights"',
    }),
    defineField({
      name: "durationDays",
      title: "Duration (Days)",
      type: "number",
      group: "details",
      description: "Numeric value for filtering/sorting",
    }),
    defineField({
      name: "destinations",
      title: "Destinations",
      type: "array",
      group: "details",
      of: [defineArrayMember({ type: "string" })],
      description: "Cities/regions visited on this tour",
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
      name: "region",
      title: "Region",
      type: "string",
      group: "details",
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
      description: "Primary tourism region for filtering",
    }),
    defineField({
      name: "groupSize",
      title: "Group Size",
      type: "string",
      group: "details",
      description: 'e.g. "2-15 travelers"',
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
      name: "badge",
      title: "Badge",
      type: "string",
      group: "details",
      description: 'e.g. "Best Seller", "Most Popular"',
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      group: "details",
      initialValue: false,
    }),
    defineField({
      name: "description",
      title: "Short Description",
      type: "text",
      group: "content",
      rows: 3,
    }),
    defineField({
      name: "highlights",
      title: "Tour Highlights",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "includes",
      title: "What's Included",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "excludes",
      title: "What's Not Included",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "itinerary",
      title: "Itinerary",
      type: "array",
      group: "content",
      of: [
        defineArrayMember({
          type: "object",
          name: "day",
          title: "Day",
          fields: [
            defineField({
              name: "dayNumber",
              title: "Day Number",
              type: "number",
            }),
            defineField({
              name: "title",
              title: "Title",
              type: "string",
            }),
            defineField({
              name: "description",
              title: "Description",
              type: "text",
              rows: 3,
            }),
            defineField({
              name: "meals",
              title: "Meals",
              type: "string",
              description: 'e.g. "Breakfast, Lunch"',
            }),
            defineField({
              name: "accommodation",
              title: "Accommodation",
              type: "string",
            }),
          ],
          preview: {
            select: { title: "title", dayNumber: "dayNumber" },
            prepare({ title, dayNumber }) {
              return { title: `Day ${dayNumber}: ${title || ""}` }
            },
          },
        }),
      ],
    }),
    defineField({
      name: "price",
      title: "Starting Price (USD)",
      type: "number",
      group: "pricing",
    }),
    defineField({
      name: "priceNote",
      title: "Price Note",
      type: "string",
      group: "pricing",
      description: 'e.g. "per person, based on 2 travelers"',
    }),
    defineField({
      name: "seo",
      title: "SEO",
      type: "object",
      group: "seo",
      fields: [
        defineField({
          name: "metaTitle",
          title: "Meta Title",
          type: "string",
        }),
        defineField({
          name: "metaDescription",
          title: "Meta Description",
          type: "text",
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: "name",
      subtitle: "duration",
      media: "mainImage",
      language: "language",
    },
    prepare({ title, subtitle, media, language }) {
      return {
        title: `${title}`,
        subtitle: `${language?.toUpperCase() || "EN"} — ${subtitle || ""}`,
        media,
      }
    },
  },
})
