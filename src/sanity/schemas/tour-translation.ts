import { defineArrayMember, defineField, defineType } from "sanity"
import { BEST_FOR_OPTIONS } from "./fields/best-for"
import { inclusionFields } from "./fields/inclusions"
import { languageField } from "./fields/language"
import { seoFields } from "./fields/seo"

export default defineType({
  name: "tourTranslation",
  title: "Tour Translation",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "tour",
      title: "Tour",
      type: "reference",
      to: [{ type: "tour" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Tour Name",
      type: "string",
      group: "content",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Short Description",
      type: "text",
      group: "content",
      rows: 3,
    }),
    defineField({
      name: "fullDescription",
      title: "Full Description",
      type: "blockContent",
      group: "content",
    }),
    defineField({
      name: "badge",
      title: "Badge",
      type: "string",
      group: "content",
      description: 'e.g. "Best Seller", "Most Popular"',
    }),
    defineField({
      name: "groupSize",
      title: "Group Size",
      type: "string",
      group: "content",
      description: 'e.g. "2-15 travelers", "Max 40 guests"',
    }),
    defineField({
      name: "priceNote",
      title: "Price Note",
      type: "string",
      group: "content",
      description: 'e.g. "per person, based on 2 travelers"',
    }),
    defineField({
      name: "highlights",
      title: "Tour Highlights",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "string" })],
    }),
    ...inclusionFields,
    defineField({
      name: "bestFor",
      title: "Best For",
      type: "array",
      group: "content",
      description: "Traveler types this product suits best",
      of: [defineArrayMember({ type: "string" })],
      options: {
        list: BEST_FOR_OPTIONS,
      },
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
    seoFields,
  ],
  preview: {
    select: {
      title: "name",
      language: "language",
      tourName: "tour.internalName",
    },
    prepare({ title, language, tourName }) {
      return {
        title: title || tourName || "(untitled)",
        subtitle: language?.toUpperCase() || "EN",
      }
    },
  },
})
