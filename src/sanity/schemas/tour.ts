import { defineArrayMember, defineField, defineType } from "sanity"
import { sharedProductFields } from "./fields/product"

export default defineType({
  name: "tour",
  title: "Tour",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "media", title: "Media" },
  ],
  fields: [
    ...sharedProductFields("tour"),
    defineField({
      name: "countries",
      title: "Countries",
      type: "array",
      group: "details",
      of: [defineArrayMember({ type: "string" })],
      description:
        'Các nước trong tour. Ví dụ: ["Vietnam", "Cambodia"]. · Countries covered by the tour. Example: ["Vietnam", "Cambodia"].',
    }),
    defineField({
      name: "tourType",
      title: "Tour Type",
      type: "string",
      group: "details",
      description:
        "Loại tour. Chọn từ danh sách có sẵn. Đừng tạo giá trị mới — phá filter. · Tour type. Pick from the known list. Don't invent new values — breaks filtering.",
      options: {
        list: [
          { title: "Private", value: "private" },
          { title: "Group", value: "group" },
          { title: "Family", value: "family" },
          { title: "Luxury", value: "luxury" },
          { title: "Adventure", value: "adventure" },
          { title: "Cultural", value: "cultural" },
        ],
      },
    }),
    defineField({
      name: "durationNights",
      title: "Duration (Nights)",
      type: "number",
      group: "details",
      description:
        "Số đêm. Phải khớp với số ngày trong itinerary trên translation. Để trống nếu là tour trong ngày. · Number of nights. Must match the number of day-entries in itinerary on the translation. Leave empty for day tours.",
    }),
    defineField({
      name: "relatedGuides",
      title: "Related Guides",
      type: "array",
      group: "details",
      description:
        "Bài hướng dẫn liên quan để hiển thị cuối trang sản phẩm. Bỏ trống → mặc định liên kết tới hub piece. · Related guides shown at the bottom of the product page. Leave empty → defaults to the hub piece.",
      of: [defineArrayMember({ type: "reference", to: [{ type: "guide" }] })],
    }),
  ],
  preview: {
    select: {
      title: "internalName",
      subtitle: "slug.current",
      media: "mainImage",
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || "(untitled)",
        subtitle: subtitle ? `/${subtitle}` : "",
        media,
      }
    },
  },
})
