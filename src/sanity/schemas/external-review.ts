import { defineField, defineType } from "sanity"

export default defineType({
  name: "externalReview",
  title: "External Review",
  type: "document",
  fields: [
    defineField({
      name: "platform",
      title: "Platform",
      type: "string",
      description:
        "Nền tảng đánh giá. Chọn Google hoặc TripAdvisor. · Review platform. Pick Google or TripAdvisor.",
      options: {
        list: [
          { title: "Google", value: "google" },
          { title: "TripAdvisor", value: "tripadvisor" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewerName",
      title: "Reviewer Name",
      type: "string",
      description:
        "Tên người đánh giá trên nền tảng gốc. · Reviewer name as shown on the source platform.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "rating",
      title: "Rating",
      type: "number",
      description:
        "Điểm đánh giá. Chỉ nhập review 4 hoặc 5 sao. · Rating value. Only 4+ star reviews are imported.",
      validation: (rule) => rule.required().min(4).max(5),
    }),
    defineField({
      name: "text",
      title: "Review Text",
      type: "text",
      description:
        "Nội dung review từ nền tảng gốc (copy nguyên văn). · Review text from the source platform (copy verbatim).",
      rows: 4,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "reviewDate",
      title: "Review Date",
      type: "date",
      description:
        "Ngày review được đăng trên nền tảng gốc. · Date the review was posted on the platform.",
      options: { dateFormat: "YYYY-MM-DD" },
    }),
    defineField({
      name: "platformUrl",
      title: "Platform URL",
      type: "url",
      description:
        "Link tới review gốc trên TripAdvisor hoặc Google. · Link to the original review on TripAdvisor or Google.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      description:
        "Đánh dấu nổi bật — hiển thị ở mục review trên trang chủ. · Featured reviews appear in the homepage section.",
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
    select: { title: "reviewerName", subtitle: "platform", rating: "rating" },
    prepare({ title, subtitle, rating }) {
      const stars = "\u2605".repeat(rating ?? 0)
      return { title: title || "(untitled)", subtitle: `${subtitle?.toUpperCase() ?? ""} ${stars}` }
    },
  },
})
