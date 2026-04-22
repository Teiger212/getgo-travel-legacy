import { defineField, defineType } from "sanity"

export default defineType({
  name: "blogAuthor",
  title: "Blog Author",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      description: "Tên tác giả hiển thị trên bài viết. · Author name shown on posts.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      description:
        "Phần URL của trang tác giả. Đổi sẽ phá liên kết — báo Moti trước khi đổi. · URL segment for the author page. Changing it breaks links — ping Moti before changing.",
      options: {
        source: "name",
        isUnique: async (slug, context) => {
          const { document, getClient } = context
          const client = getClient({ apiVersion: "2024-01-01" })
          const id = document?._id.replace(/^drafts\./, "")
          const count = await client.fetch(
            `count(*[_type == "blogAuthor" && slug.current == $slug && !(_id in [$id, $draftId])])`,
            { slug, id, draftId: `drafts.${id}` },
          )
          return count === 0
        },
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "photo",
      title: "Photo",
      type: "image",
      description:
        "Ảnh tác giả. Ảnh vuông hoặc chân dung là tốt nhất. · Author photo. Square or portrait orientation works best.",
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
      name: "bio",
      title: "Bio",
      type: "text",
      description:
        "Tiểu sử tác giả (2-3 câu). Hiển thị dưới tên tác giả trên bài viết. · Author bio (2-3 sentences). Shown under the author name on posts.",
      rows: 3,
    }),
    defineField({
      name: "credentials",
      title: "Credentials",
      type: "array",
      of: [{ type: "string" }],
      description:
        "Bằng cấp/kinh nghiệm. Ví dụ: '10+ years in Vietnam tourism', 'Certified tour guide'. · Credentials. Example: '10+ years in Vietnam tourism', 'Certified tour guide'.",
    }),
    defineField({
      name: "socialLinks",
      title: "Social Links",
      type: "array",
      description:
        "Link mạng xã hội của tác giả (tuỳ chọn). · Author's social media links (optional).",
      of: [
        {
          type: "object",
          fields: [
            defineField({
              name: "platform",
              title: "Platform",
              type: "string",
              description: "Chọn nền tảng từ danh sách. · Pick the platform from the list.",
              options: {
                list: [
                  { title: "Instagram", value: "instagram" },
                  { title: "Threads", value: "threads" },
                  { title: "Facebook", value: "facebook" },
                  { title: "TikTok", value: "tiktok" },
                  { title: "YouTube", value: "youtube" },
                  { title: "Website", value: "website" },
                ],
              },
            }),
            defineField({
              name: "url",
              title: "URL",
              type: "url",
              description: "URL đầy đủ tới trang cá nhân. · Full URL to the profile.",
            }),
          ],
          preview: {
            select: { title: "platform", subtitle: "url" },
          },
        },
      ],
    }),
    defineField({
      name: "isContributor",
      title: "Is Contributor",
      type: "boolean",
      description:
        "Cờ nội bộ. Đừng chỉnh — quản lý tự động. · Internal flag. Don't edit — managed automatically.",
      hidden: true,
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: "name",
      subtitle: "bio",
      media: "photo",
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || "(untitled)",
        subtitle: subtitle ? subtitle.slice(0, 80) : "",
        media,
      }
    },
  },
})
