import { defineArrayMember, defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

export default defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  // Enforce the siteSettings-{language} ID convention. SITE_SETTINGS_QUERY looks up
  // docs by fixed ID ("siteSettings-" + $language); an auto-ID'd doc would silently
  // fall back to English. Validation catches the mistake at publish time.
  validation: (rule) =>
    rule.custom((doc) => {
      if (!doc?._id || typeof doc.language !== "string") return true
      const baseId = String(doc._id).replace(/^drafts\./, "")
      const expected = `siteSettings-${doc.language}`
      return baseId === expected
        ? true
        : `Document _id must be "${expected}" to be found by SITE_SETTINGS_QUERY (got "${baseId}"). Create via the Studio structure builder to avoid this.`
    }),
  fields: [
    languageField,
    defineField({
      name: "heroHeadline",
      title: "Hero Headline",
      type: "string",
      description:
        "Tiêu đề lớn trên trang chủ. Tiếng Anh dùng ẩn dụ 'Lantern Route' — cần rewrite nếu đổi thương hiệu. · Main headline on the homepage. The English version uses the 'Lantern Route' metaphor — any rebrand requires rewriting it.",
    }),
    defineField({
      name: "heroSubheadline",
      title: "Hero Subheadline",
      type: "text",
      description:
        "Dòng phụ dưới heroHeadline. 1-2 câu ngắn. · Subheadline below the hero headline. 1-2 short sentences.",
    }),
    defineField({
      name: "heroImage",
      title: "Hero Background Image",
      type: "image",
      description:
        "Ảnh nền toàn màn hình cho hero trang chủ. Đề xuất: 1920×1080 trở lên, landscape. · Full-screen background image for the homepage hero section. Recommended: 1920×1080 or larger, landscape orientation.",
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
      name: "ogImage",
      title: "Default OG Image",
      type: "image",
      description:
        "Ảnh chia sẻ mặc định trên mạng xã hội (1200×630). Dùng khi trang không có ảnh riêng. · Default social sharing image (1200×630). Used when pages don't have their own.",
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
      name: "aboutImage",
      title: "About Page Story Image",
      type: "image",
      description:
        "Ảnh cho phần 'Our Story' trên trang About. · Image for the 'Our Story' section on the About page.",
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
      name: "cruisePlaceholderImage",
      title: "Cruise Placeholder Image",
      type: "image",
      description:
        "Ảnh dự phòng khi cruise chưa có ảnh riêng. · Fallback image shown when a cruise doesn't have its own photo.",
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
      name: "stats",
      title: "Stats",
      type: "array",
      description:
        "Số liệu hiển thị trên trang About. Ví dụ: '10+ năm kinh nghiệm'. · Statistics shown on the About page. Example: '10+ years of experience'.",
      of: [
        defineArrayMember({
          type: "object",
          name: "stat",
          title: "Stat",
          fields: [
            defineField({
              name: "value",
              title: "Value",
              type: "string",
              description:
                "Con số hoặc giá trị. Ví dụ: '10+', '500+'. · Number or value. Example: '10+', '500+'.",
            }),
            defineField({
              name: "label",
              title: "Label",
              type: "string",
              description:
                "Nhãn mô tả con số. Ví dụ: 'Years of experience'. · Label describing the number. Example: 'Years of experience'.",
            }),
          ],
          preview: {
            select: { title: "value", subtitle: "label" },
          },
        }),
      ],
    }),
    defineField({
      name: "usps",
      title: "Unique Selling Points",
      type: "array",
      description:
        "Các điểm mạnh hiển thị trên trang chủ (3-4 USP là đẹp). · Selling points shown on the homepage (3-4 USPs works best).",
      of: [
        defineArrayMember({
          type: "object",
          name: "usp",
          title: "USP",
          fields: [
            defineField({
              name: "icon",
              title: "Icon",
              type: "string",
              description:
                "Tên icon Lucide. Ví dụ: ShieldCheck, BadgeDollarSign. Xem lucide.dev/icons. · Lucide icon name. Example: ShieldCheck, BadgeDollarSign. See lucide.dev/icons.",
            }),
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              description: "Tiêu đề ngắn của USP. · Short title of the USP.",
            }),
            defineField({
              name: "description",
              title: "Description",
              type: "text",
              description:
                "Mô tả ngắn (1-2 câu) giải thích USP. · Short description (1-2 sentences) explaining the USP.",
            }),
          ],
          preview: {
            select: { title: "title", subtitle: "icon" },
          },
        }),
      ],
    }),
    defineField({
      name: "contactEmail",
      title: "Contact Email",
      type: "string",
      description:
        "Email liên hệ hiển thị trong footer và trang Contact. · Contact email shown in footer and Contact page.",
    }),
    defineField({
      name: "contactPhone",
      title: "Contact Phone",
      type: "string",
      description:
        "Số điện thoại liên hệ. Dùng định dạng quốc tế (ví dụ: +84...). · Contact phone number. Use international format (e.g. +84...).",
    }),
    defineField({
      name: "officeAddress",
      title: "Office Address",
      type: "text",
      description:
        "Địa chỉ văn phòng hiển thị trong footer và trang Contact. · Office address shown in footer and Contact page.",
    }),
    defineField({
      name: "operatingHours",
      title: "Operating Hours",
      type: "string",
      description:
        "Giờ làm việc. Ví dụ: 'Mon-Fri, 9am-6pm ICT'. · Operating hours. Example: 'Mon-Fri, 9am-6pm ICT'.",
    }),
    defineField({
      name: "socialLinks",
      title: "Social Links",
      type: "array",
      description:
        "Link mạng xã hội hiển thị trong footer. · Social media links shown in the footer.",
      of: [
        defineArrayMember({
          type: "object",
          name: "socialLink",
          title: "Social Link",
          fields: [
            defineField({
              name: "platform",
              title: "Platform",
              type: "string",
              description: "Chọn nền tảng từ danh sách. · Pick the platform from the list.",
              options: {
                list: [
                  { title: "Facebook", value: "Facebook" },
                  { title: "Instagram", value: "Instagram" },
                  { title: "YouTube", value: "YouTube" },
                  { title: "TripAdvisor", value: "TripAdvisor" },
                ],
              },
            }),
            defineField({
              name: "url",
              title: "URL",
              type: "url",
              description:
                "URL đầy đủ tới trang mạng xã hội. · Full URL to the social media profile.",
            }),
          ],
          preview: {
            select: { title: "platform", subtitle: "url" },
          },
        }),
      ],
    }),
    defineField({
      name: "ratingValue",
      title: "Rating Value",
      type: "number",
      description:
        "Điểm đánh giá trung bình (ví dụ: 5.0) từ TripAdvisor hoặc Google Reviews. Để trống sẽ ẩn rating trên Google. · Average rating (e.g. 5.0) from TripAdvisor or Google Reviews. Leave empty to hide rating from search results.",
      validation: (Rule) => Rule.min(1).max(5).precision(1),
    }),
    defineField({
      name: "ratingCount",
      title: "Rating Count",
      type: "number",
      description:
        "Tổng số đánh giá/review. Cập nhật khi có review mới. · Total number of ratings/reviews. Update when new reviews come in.",
      validation: (Rule) => Rule.min(0).integer(),
    }),
    defineField({
      name: "bestRating",
      title: "Best Rating",
      type: "number",
      description: "Điểm tối đa có thể (thường là 5). · Maximum possible rating. Usually 5.",
      initialValue: 5,
      validation: (Rule) => Rule.min(1).max(10).integer(),
    }),
  ],
  preview: {
    select: {
      language: "language",
    },
    prepare({ language }) {
      return {
        title: `Site Settings — ${language?.toUpperCase() || "EN"}`,
      }
    },
  },
})
