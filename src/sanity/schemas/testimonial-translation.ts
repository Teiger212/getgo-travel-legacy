import { defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

export default defineType({
  name: "testimonialTranslation",
  title: "Testimonial Translation",
  type: "document",
  fields: [
    defineField({
      name: "testimonial",
      title: "Testimonial",
      type: "reference",
      to: [{ type: "testimonial" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "text",
      title: "Text",
      type: "text",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "name",
      language: "language",
      testimonialName: "testimonial.internalName",
    },
    prepare({ title, language, testimonialName }) {
      return {
        title: title || testimonialName || "(untitled)",
        subtitle: language?.toUpperCase() || "EN",
      }
    },
  },
})
