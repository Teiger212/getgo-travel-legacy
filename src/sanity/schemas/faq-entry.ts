import { defineField, defineType } from "sanity"

const CATEGORY_OPTIONS = [
  { title: "Booking & Payment", value: "booking-payment" },
  { title: "Tours & Cruises", value: "tours-cruises" },
  { title: "Practical Information", value: "practical" },
  { title: "Communication & Support", value: "communication" },
  { title: "What's Included", value: "inclusions" },
] as const

export default defineType({
  name: "faqEntry",
  title: "FAQ Entry",
  type: "document",
  groups: [{ name: "details", title: "Details", default: true }],
  fields: [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      group: "details",
      description:
        "Tên nội bộ để nhận biết trong Studio — không hiển thị trên site. Translation giữ câu hỏi hiển thị. · Internal name for Studio identification — not shown on the site. Translations hold the localized question.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      group: "details",
      description:
        "Nhóm hiển thị trên trang /faq. Mỗi nhóm là một section riêng. · Grouping on the /faq page. Each category renders as its own section.",
      options: {
        list: CATEGORY_OPTIONS.map(({ title, value }) => ({ title, value })),
        layout: "dropdown",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "order",
      title: "Order",
      type: "number",
      group: "details",
      description:
        "Thứ tự sắp xếp trong nhóm — số nhỏ hơn lên trước. Để trống sẽ dùng thứ tự alphabet. · Manual sort order within the category — lower numbers appear first. Leave blank to fall back to alphabetical.",
    }),
    defineField({
      name: "isFeatured",
      title: "Featured",
      type: "boolean",
      group: "details",
      description:
        "Đánh dấu là FAQ nổi bật — sẽ lên đầu trang /faq. · Mark as a featured FAQ — surfaces to the top of the /faq page.",
      initialValue: false,
    }),
  ],
  preview: {
    select: {
      title: "internalName",
      subtitle: "category",
    },
    prepare({ title, subtitle }) {
      const label = CATEGORY_OPTIONS.find((o) => o.value === subtitle)?.title ?? subtitle ?? ""
      return {
        title: title || "(untitled)",
        subtitle: label,
      }
    },
  },
})
