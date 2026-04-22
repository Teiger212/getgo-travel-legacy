import { defineField, defineType } from "sanity"

export default defineType({
  name: "testimonial",
  title: "Testimonial",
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
      name: "rating",
      title: "Rating",
      type: "number",
      description:
        "Điểm đánh giá từ 1 (kém) đến 5 (xuất sắc). · Rating from 1 (poor) to 5 (excellent).",
      validation: (rule) => rule.min(1).max(5),
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      description:
        "Đánh dấu testimonial nổi bật — hiển thị trên trang chủ. · Mark as featured — surfaces on the homepage.",
      initialValue: false,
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
      rating: "rating",
    },
    prepare({ title, rating }) {
      return {
        title: title || "(untitled)",
        subtitle: rating != null ? `${rating}/5 stars` : "",
      }
    },
  },
})
