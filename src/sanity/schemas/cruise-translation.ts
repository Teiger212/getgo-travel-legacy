import { defineArrayMember, defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

export default defineType({
  name: "cruiseTranslation",
  title: "Cruise Translation",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "cruise",
      title: "Cruise",
      type: "reference",
      to: [{ type: "cruise" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Cruise Name",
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
      description: 'e.g. "2 Days / 1 Night"',
    }),
    defineField({
      name: "badge",
      title: "Badge",
      type: "string",
      group: "content",
      description: 'e.g. "Best Seller", "Top Rated"',
    }),
    defineField({
      name: "guests",
      title: "Guests",
      type: "string",
      group: "content",
      description: 'e.g. "Max 40 guests"',
    }),
    defineField({
      name: "fullDescription",
      title: "Full Description",
      type: "blockContent",
      group: "content",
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
              name: "dayTitle",
              title: "Day Title",
              type: "string",
            }),
            defineField({
              name: "dayDescription",
              title: "Day Description",
              type: "string",
            }),
            defineField({
              name: "activities",
              title: "Activities",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "activity",
                  title: "Activity",
                  fields: [
                    defineField({
                      name: "time",
                      title: "Time",
                      type: "string",
                    }),
                    defineField({
                      name: "activity",
                      title: "Activity",
                      type: "string",
                    }),
                  ],
                  preview: {
                    select: { title: "time", subtitle: "activity" },
                  },
                }),
              ],
            }),
          ],
          preview: {
            select: { title: "dayTitle" },
          },
        }),
      ],
    }),
    defineField({
      name: "bookingFeatures",
      title: "Booking Highlights",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "inclusions",
      title: "What's Included",
      type: "array",
      group: "content",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "exclusions",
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
      name: "cabinTypes",
      title: "Cabin Types",
      type: "array",
      group: "content",
      of: [
        defineArrayMember({
          type: "object",
          name: "cabin",
          title: "Cabin",
          fields: [
            defineField({
              name: "name",
              title: "Cabin Name",
              type: "string",
            }),
            defineField({
              name: "slug",
              title: "Slug",
              type: "slug",
              options: { source: "name" },
            }),
            defineField({
              name: "subtitle",
              title: "Subtitle",
              type: "string",
            }),
            defineField({
              name: "image",
              title: "Image",
              type: "image",
              options: { hotspot: true },
              fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
            }),
            defineField({
              name: "description",
              title: "Description",
              type: "text",
            }),
            defineField({
              name: "size",
              title: "Size",
              type: "string",
            }),
            defineField({
              name: "price",
              title: "Price (USD)",
              type: "number",
            }),
            defineField({
              name: "amenities",
              title: "Amenities",
              type: "array",
              of: [defineArrayMember({ type: "string" })],
            }),
          ],
          preview: {
            select: { title: "name", subtitle: "subtitle" },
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
      cruiseName: "cruise.internalName",
    },
    prepare({ title, language, cruiseName }) {
      return {
        title: title || cruiseName || "(untitled)",
        subtitle: language?.toUpperCase() || "EN",
      }
    },
  },
})
