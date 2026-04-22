import { defineField, defineType } from "sanity"
import { languageField } from "./fields/language"
import { seoFields } from "./fields/seo"

export default defineType({
  name: "blogPostTranslation",
  title: "Blog Post Translation",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "blogPost",
      title: "Blog Post",
      type: "reference",
      description:
        "Bài viết gốc mà bản dịch này thuộc về. Đừng đổi sau khi tạo. · Parent blog post this translation belongs to. Don't change after creation.",
      to: [{ type: "blogPost" }],
      validation: (rule) => rule.required(),
    }),
    { ...languageField, group: "content" },
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "content",
      description:
        "Tiêu đề bài viết hiển thị trên card và đầu trang chi tiết. · Post title shown on cards and at the top of the detail page.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "excerpt",
      title: "Excerpt",
      type: "text",
      rows: 3,
      group: "content",
      description:
        "Đoạn trích ngắn (1-2 câu) hiển thị trên card. · Short excerpt (1-2 sentences) shown on cards.",
    }),
    defineField({
      name: "body",
      title: "Body",
      type: "blockContent",
      group: "content",
      description:
        "Nội dung bài viết. Hỗ trợ định dạng rich text, ảnh và link. · Post body. Supports rich text, images, and links.",
    }),
    defineField({
      name: "readTime",
      title: "Read Time",
      type: "string",
      description:
        "Thời gian đọc ước tính. Ví dụ: '8 min read'. · Estimated read time. Example: '8 min read'.",
      group: "content",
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
