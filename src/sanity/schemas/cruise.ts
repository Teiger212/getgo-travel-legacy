import { defineArrayMember, defineField, defineType } from "sanity"

export default defineType({
  name: "cruise",
  title: "Cruise",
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
        "For Studio identification only — not shown on the site. Translations have the localized cruise name.",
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
            `count(*[_type == "cruise" && slug.current == $slug && !(_id in [$id, $draftId])])`,
            { slug, id, draftId: `drafts.${id}` },
          )
          return count === 0
        },
      },
      validation: (rule) => rule.required(),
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
      name: "mainImage",
      title: "Main Image",
      type: "image",
      group: "media",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
    }),
    defineField({
      name: "gallery",
      title: "Gallery",
      type: "array",
      group: "media",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
        }),
      ],
    }),
    defineField({
      name: "sourceImageUrls",
      title: "Source Image URLs",
      type: "array",
      group: "media",
      hidden: true,
      description:
        "Temporary: external image URLs from scraped sources. Will be replaced with Sanity assets.",
      of: [defineArrayMember({ type: "string" })],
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
