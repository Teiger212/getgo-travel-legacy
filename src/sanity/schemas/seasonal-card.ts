import { defineField, defineType } from "sanity";
import { languageField } from "./fields/language";

export default defineType({
  name: "seasonalCard",
  title: "Seasonal Card",
  type: "document",
  fields: [
    languageField,
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
      description: 'e.g. "October - December"',
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 3,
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
      language: "language",
    },
    prepare({ title, language }) {
      return {
        title,
        subtitle: language?.toUpperCase() || "EN",
      }
    },
  },
});
