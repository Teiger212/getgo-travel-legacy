import { defineField, defineType } from "sanity"

export default defineType({
  name: "teamMember",
  title: "Team Member",
  type: "document",
  fields: [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      description:
        "Tên nội bộ để nhận biết trong Studio — bản dịch có tên theo ngôn ngữ. · For Studio identification only — translations have the localized name.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "photo",
      title: "Photo",
      type: "image",
      description:
        "Ảnh thành viên hiển thị trên trang About. Ảnh vuông hoặc chân dung là tốt nhất. · Team member photo shown on the About page. Square or portrait orientation works best.",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          type: "string",
          title: "Alternative Text",
          description:
            "Mô tả ảnh cho SEO và trình đọc màn hình. · Image description for SEO and screen readers.",
        }),
      ],
    }),
    defineField({
      name: "order",
      title: "Display Order",
      type: "number",
      description:
        "Thứ tự hiển thị. Số nhỏ lên trước. · Display order. Lower numbers appear first.",
    }),
  ],
  preview: {
    select: {
      title: "internalName",
      media: "photo",
    },
    prepare({ title, media }) {
      return {
        title: title || "(untitled)",
        media,
      }
    },
  },
})
