import { defineField, defineType } from "sanity"

export default defineType({
  name: "blogPost",
  title: "Blog Post",
  type: "document",
  fields: [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      description:
        "Tên nội bộ để nhận biết trong Studio — không hiển thị trên site. Bản dịch có title riêng. · For Studio identification only — not shown on the site. Translations have the localized post title.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      description:
        "Phần URL của bài viết. Đổi sẽ phá liên kết SEO — báo Moti trước khi đổi. · URL segment for the post. Changing it breaks SEO — ping Moti before changing.",
      options: {
        source: "internalName",
        isUnique: async (slug, context) => {
          const { document, getClient } = context
          const client = getClient({ apiVersion: "2024-01-01" })
          const id = document?._id.replace(/^drafts\./, "")
          const count = await client.fetch(
            `count(*[_type == "blogPost" && slug.current == $slug && !(_id in [$id, $draftId])])`,
            { slug, id, draftId: `drafts.${id}` },
          )
          return count === 0
        },
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "author",
      title: "Author",
      type: "reference",
      description:
        "Tác giả bài viết. Chọn từ danh sách Blog Authors. · Post author. Pick from the Blog Authors list.",
      to: [{ type: "blogAuthor" }],
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "string",
      description:
        "Chủ đề bài viết. Chọn từ danh sách có sẵn. Đừng tạo giá trị mới — phá filter. · Post category. Pick from the known list. Don't invent new values — breaks filtering.",
      options: {
        list: [
          { title: "Travel Tips", value: "travel-tips" },
          { title: "Destination Guides", value: "destination-guides" },
          { title: "Cruise Reviews", value: "cruise-reviews" },
          { title: "Culture & History", value: "culture-history" },
          { title: "Food & Drink", value: "food-drink" },
          { title: "Planning & Logistics", value: "planning-logistics" },
        ],
      },
    }),
    defineField({
      name: "publishedAt",
      title: "Published At",
      type: "datetime",
      description:
        "Ngày xuất bản. Bài viết chỉ lên site khi ngày này đã tới. · Publish date. Post only goes live once this date has passed.",
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      description:
        "Đánh dấu bài nổi bật — hiển thị ở mục featured trên trang blog. · Mark as featured — surfaces in the featured section on the blog page.",
      initialValue: false,
    }),
    defineField({
      name: "regions",
      title: "Regions",
      type: "array",
      of: [{ type: "string" }],
      options: {
        list: [
          { title: "Ha Long Bay", value: "halong" },
          { title: "Hanoi", value: "hanoi" },
          { title: "Sapa", value: "sapa" },
          { title: "Northeast", value: "northeast" },
          { title: "Ninh Binh", value: "ninhbinh" },
          { title: "Hue", value: "hue" },
          { title: "Hoi An", value: "hoian" },
          { title: "Central Highlands", value: "centralHighlands" },
          { title: "South Coast", value: "southCoast" },
          { title: "Ho Chi Minh City", value: "hochiminh" },
          { title: "Mekong Delta", value: "mekong" },
        ],
      },
      description:
        "Chọn vùng bài viết nhắc tới (dùng cho filter theo vùng). Để trống nếu là multi-region. · Select the regions this post covers (used for region-based filtering). Leave empty if multi-region.",
    }),
    defineField({
      name: "relatedProducts",
      title: "Related Products",
      type: "array",
      description:
        "Tour/cruise liên quan hiển thị cuối bài viết. · Related tours/cruises shown at the bottom of the post.",
      of: [
        {
          type: "reference",
          to: [{ type: "tour" }, { type: "cruise" }],
        },
      ],
    }),
    defineField({
      name: "featuredImage",
      title: "Featured Image",
      type: "image",
      description:
        "Ảnh nổi bật hiển thị trên card bài viết và đầu trang chi tiết. Dùng ảnh landscape chất lượng cao. · Featured image shown on the post card and at the top of the detail page. Use a high-quality landscape photo.",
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
  ],
  preview: {
    select: {
      title: "internalName",
      subtitle: "category",
      media: "featuredImage",
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || "(untitled)",
        subtitle: subtitle || "",
        media,
      }
    },
  },
})
