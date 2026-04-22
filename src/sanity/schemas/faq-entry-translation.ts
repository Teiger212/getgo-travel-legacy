import { defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

export default defineType({
  name: "faqEntryTranslation",
  title: "FAQ Entry Translation",
  type: "document",
  groups: [{ name: "content", title: "Content", default: true }],
  fields: [
    defineField({
      name: "faqEntry",
      title: "FAQ Entry",
      type: "reference",
      description:
        "FAQ gốc mà bản dịch này thuộc về. Đừng đổi sau khi tạo. · Parent FAQ entry this translation belongs to. Don't change after creation.",
      to: [{ type: "faqEntry" }],
      validation: (rule) => rule.required(),
    }),
    { ...languageField, group: "content" },
    defineField({
      name: "question",
      title: "Question",
      type: "string",
      group: "content",
      description:
        "Câu hỏi hiển thị trên trang /faq — nên ngắn gọn, dạng câu hỏi tự nhiên. · Question shown on the /faq page — keep short and phrased naturally.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "answer",
      title: "Answer",
      type: "text",
      rows: 4,
      group: "content",
      description:
        "Câu trả lời — plain text (không phải rich text). Giữ ngắn gọn: 1–3 câu. · Plain-text answer (not rich text). Keep it short: 1–3 sentences.",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "question",
      language: "language",
    },
    prepare({ title, language }) {
      return {
        title: title || "(untitled)",
        subtitle: language?.toUpperCase() || "",
      }
    },
  },
})
