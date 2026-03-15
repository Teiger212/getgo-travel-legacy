import { defineField, defineType } from "sanity";
import { languageField } from "./fields/language";

export default defineType({
  name: "testimonial",
  title: "Testimonial",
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
      name: "location",
      title: "Location",
      type: "string",
      description: 'e.g. "Sydney, Australia"',
    }),
    defineField({
      name: "text",
      title: "Text",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "rating",
      title: "Rating",
      type: "number",
      validation: (rule) => rule.min(1).max(5),
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      initialValue: false,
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
      subtitle: "location",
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
