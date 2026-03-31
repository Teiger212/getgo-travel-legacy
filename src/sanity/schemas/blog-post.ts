import { defineField, defineType } from "sanity"

export default defineType({
  name: "blogPost",
  title: "Blog Post",
  type: "document",
  fields: [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      description:
        "For Studio identification only — not shown on the site. Translations have the localized post title.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: {
        source: "internalName",
        isUnique: async (slug, context) => {
          const { document, getClient } = context
          const client = getClient({ apiVersion: "2024-01-01" })
          const id = document?._id.replace(/^drafts\./, "")
          const count = await client.fetch(
            `count(*[_type == "blogPost" && slug.current == $slug && !(_id in [$id, $draftId])])`,
            { slug, id, draftId: `drafts.${id}` },
          )
          return count === 0
        },
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "author",
      title: "Author",
      type: "reference",
      to: [{ type: "blogAuthor" }],
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      options: {
        list: [
          { title: "Travel Tips", value: "travel-tips" },
          { title: "Destination Guides", value: "destination-guides" },
          { title: "Cruise Reviews", value: "cruise-reviews" },
          { title: "Culture & History", value: "culture-history" },
          { title: "Food & Drink", value: "food-drink" },
          { title: "Planning & Logistics", value: "planning-logistics" },
        ],
      },
    }),
    defineField({
      name: "publishedAt",
      title: "Published At",
      type: "datetime",
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "regions",
      title: "Regions",
      type: "array",
      of: [{ type: "string" }],
      options: {
        list: [
          { title: "Ha Long Bay", value: "halong" },
          { title: "Hanoi", value: "hanoi" },
          { title: "Sapa", value: "sapa" },
          { title: "Northeast", value: "northeast" },
          { title: "Ninh Binh", value: "ninhbinh" },
          { title: "Hue", value: "hue" },
          { title: "Hoi An", value: "hoian" },
          { title: "Central Highlands", value: "centralHighlands" },
          { title: "South Coast", value: "southCoast" },
          { title: "Ho Chi Minh City", value: "hochiminh" },
          { title: "Mekong Delta", value: "mekong" },
        ],
      },
      description: "Select the regions this post covers (used for region-based filtering).",
    }),
    defineField({
      name: "relatedProducts",
      title: "Related Products",
      type: "array",
      of: [
        {
          type: "reference",
          to: [{ type: "tour" }, { type: "cruise" }],
        },
      ],
    }),
    defineField({
      name: "featuredImage",
      title: "Featured Image",
      type: "image",
      options: { hotspot: true },
      fields: [defineField({ name: "alt", type: "string", title: "Alternative Text" })],
    }),
  ],
  preview: {
    select: {
      title: "internalName",
      subtitle: "category",
      media: "featuredImage",
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || "(untitled)",
        subtitle: subtitle || "",
        media,
      }
    },
  },
})
