import { defineField } from "sanity"

export const seoFields = defineField({
  name: "seo",
  title: "SEO",
  type: "object",
  group: "seo",
  description:
    "Tự động sinh từ name + description nếu để trống. · Auto-generated from name + description if left empty.",
  fields: [
    defineField({
      name: "metaTitle",
      title: "Meta Title",
      type: "string",
      description:
        "Tiêu đề hiển thị trên Google (~60 ký tự). Để trống sẽ dùng name. · Title shown on Google (~60 chars). Leave empty to use name.",
    }),
    defineField({
      name: "metaDescription",
      title: "Meta Description",
      type: "text",
      description:
        "Mô tả ngắn trên Google (~155 ký tự). Để trống sẽ dùng description. · Short description on Google (~155 chars). Leave empty to use description.",
    }),
  ],
})
