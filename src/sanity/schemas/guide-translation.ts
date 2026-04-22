import { defineField, defineType } from "sanity"
import { languageField } from "./fields/language"
import { seoFields } from "./fields/seo"

export default defineType({
  name: "guideTranslation",
  title: "Guide Translation",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "guide",
      title: "Guide",
      type: "reference",
      description:
        "Bài hướng dẫn gốc mà bản dịch này thuộc về. Đừng đổi sau khi tạo. · Parent guide this translation belongs to. Don't change after creation.",
      to: [{ type: "guide" }],
      validation: (rule) => rule.required(),
    }),
    { ...languageField, group: "content" },
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "content",
      description:
        "Tiêu đề bài viết hiển thị trên card và đầu trang chi tiết. · Guide title shown on cards and at the top of the detail page.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "excerpt",
      title: "Excerpt",
      type: "text",
      rows: 3,
      group: "content",
      description:
        "Tóm tắt 1-2 câu hiển thị trên card và meta description. · 1-2 sentence summary shown on cards and used as the SEO meta description fallback.",
    }),
    defineField({
      name: "body",
      title: "Body",
      type: "blockContent",
      group: "content",
      description:
        "Nội dung bài viết. Hỗ trợ rich text, ảnh, link nội bộ. Bản tiếng Anh là fallback cho mọi ngôn ngữ khác. · Guide body. Supports rich text, images, internal links. English is the fallback for every other language.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "tableOfContents",
      title: "Show Table of Contents",
      type: "boolean",
      group: "content",
      description:
        "Hiển thị mục lục tự động (chưa triển khai trên UI tại lúc launch). · Show an auto-generated table of contents (not yet rendered in UI at launch).",
      initialValue: false,
    }),
    { ...seoFields, group: "seo" },
  ],
  preview: {
    select: {
      title: "title",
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
