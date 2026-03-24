import { defineArrayMember, defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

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
      name: "duration",
      title: "Duration",
      type: "string",
      group: "content",
      description: 'e.g. "15 Days / 14 Nights"',
    }),
    defineField({
      name: "badge",
      title: "Badge",
      type: "string",
      group: "content",
      description: 'e.g. "Best Seller", "Most Popular"',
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
      name: "bestFor",
      title: "Best For",
      type: "array",
      group: "content",
      description: "Traveler types this product suits best",
      of: [defineArrayMember({ type: "string" })],
      options: {
        list: [
          { title: "Couples", value: "couples" },
          { title: "Families", value: "families" },
          { title: "Solo Travelers", value: "solo" },
          { title: "Groups", value: "groups" },
          { title: "Adventure", value: "adventure" },
          { title: "Luxury", value: "luxury" },
          { title: "Honeymoon", value: "honeymoon" },
          { title: "Photography", value: "photography" },
          { title: "Culture", value: "culture" },
          { title: "Budget", value: "budget" },
        ],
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
