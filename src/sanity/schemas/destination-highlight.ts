import { defineField, defineType } from "sanity";
import { languageField } from "./fields/language";

export default defineType({
  name: "destinationHighlight",
  title: "Destination Highlight",
  type: "document",
  fields: [
    languageField,
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "icon",
      title: "Lucide Icon Name",
      type: "string",
      description: "e.g. Mountain, Waves, Fish",
    }),
    defineField({
      name: "order",
      title: "Display Order",
      type: "number",
    }),
  ],
  preview: {
    select: {
      title: "title",
      subtitle: "icon",
      language: "language",
    },
    prepare({ title, subtitle, language }) {
      return {
        title,
        subtitle: `${language?.toUpperCase() || "EN"} — ${subtitle || ""}`,
      }
    },
  },
});
