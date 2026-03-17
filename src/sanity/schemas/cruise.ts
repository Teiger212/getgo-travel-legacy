import { defineArrayMember, defineField, defineType } from "sanity";
import { languageField } from "./fields/language";

export default defineType({
  name: "cruise",
  title: "Cruise",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "content", title: "Content" },
    { name: "pricing", title: "Pricing & Cabins" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    languageField,
    defineField({
      name: "name",
      title: "Cruise Name",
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
            `count(*[_type == "cruise" && slug.current == $slug && language == $language && !(_id in [$id, $draftId])])`,
            { slug, language, id, draftId: `drafts.${id}` }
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
      description: 'e.g. "2 Days / 1 Night"',
    }),
    defineField({
      name: "location",
      title: "Location",
      type: "string",
      group: "details",
      options: {
        list: [
          { title: "Ha Long Bay", value: "Ha Long Bay" },
          { title: "Lan Ha Bay", value: "Lan Ha Bay" },
          { title: "Bai Tu Long Bay", value: "Bai Tu Long Bay" },
        ],
      },
    }),
    defineField({
      name: "launchYear",
      title: "Launch Year",
      type: "number",
      group: "details",
    }),
    defineField({
      name: "cabinCount",
      title: "Number of Cabins",
      type: "number",
      group: "details",
    }),
    defineField({
      name: "guests",
      title: "Guests",
      type: "string",
      group: "details",
      description: 'e.g. "Max 40 guests"',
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
      description: 'e.g. "Best Seller", "Top Rated"',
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
      name: "price",
      title: "Starting Price (USD)",
      type: "number",
      group: "pricing",
    }),
    defineField({
      name: "cabinTypes",
      title: "Cabin Types",
      type: "array",
      group: "pricing",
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
});
