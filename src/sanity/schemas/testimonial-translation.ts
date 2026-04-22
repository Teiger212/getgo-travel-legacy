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
      description:
        "Testimonial gốc mà bản dịch này thuộc về. Đừng đổi sau khi tạo. · Parent testimonial this translation belongs to. Don't change after creation.",
      to: [{ type: "testimonial" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      description:
        "Tên khách hàng hiển thị dưới testimonial. · Guest name shown below the testimonial.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "text",
      title: "Text",
      type: "text",
      description: "Nội dung testimonial (2-4 câu). · Testimonial text (2-4 sentences).",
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
