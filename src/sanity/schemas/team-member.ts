import { defineField, defineType } from "sanity";
import { languageField } from "./fields/language";

export default defineType({
  name: "teamMember",
  title: "Team Member",
  type: "document",
  fields: [
    languageField,
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "role",
      title: "Role",
      type: "string",
    }),
    defineField({
      name: "bio",
      title: "Bio",
      type: "text",
      rows: 4,
    }),
    defineField({
      name: "photo",
      title: "Photo",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "order",
      title: "Display Order",
      type: "number",
    }),
  ],
  preview: {
    select: {
      title: "name",
      subtitle: "role",
      media: "photo",
      language: "language",
    },
    prepare({ title, subtitle, media, language }) {
      return {
        title,
        subtitle: `${language?.toUpperCase() || "EN"} — ${subtitle || ""}`,
        media,
      }
    },
  },
});
