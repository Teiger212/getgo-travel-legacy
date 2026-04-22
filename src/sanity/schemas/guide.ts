import { defineArrayMember, defineField, defineType } from "sanity"
import { regionsField } from "./fields/regions"
import { slugField } from "./fields/slug"

export default defineType({
  name: "guide",
  title: "Guide",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "media", title: "Media" },
  ],
  fields: [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      group: "details",
      description:
        "Tên nội bộ để nhận biết trong Studio — không hiển thị trên site. Translation giữ tiêu đề hiển thị. · Internal name for Studio identification — not shown on the site. Translations hold the localized title.",
      validation: (rule) => rule.required(),
    }),
    slugField("guide"),
    {
      ...regionsField,
      description:
        "Vùng liên quan (tuỳ chọn). Bỏ trống nếu là hướng dẫn chung. · Optional regions this guide is relevant to. Leave empty for general guides.",
    },
    defineField({
      name: "isFeatured",
      title: "Featured",
      type: "boolean",
      group: "details",
      description:
        "Đánh dấu bài viết nổi bật — sẽ lên đầu trang /guides. · Mark as a featured guide — surfaces to the top of the /guides listing.",
      initialValue: false,
    }),
    defineField({
      name: "lastReviewed",
      title: "Last Reviewed",
      type: "date",
      group: "details",
      description:
        "Ngày cập nhật / kiểm tra gần nhất. Hiển thị 'Last reviewed' trên trang chi tiết. Không phải publish date — bài viết evergreen, cập nhật tại chỗ. · Date this guide was last reviewed/updated. Shown as 'Last reviewed' on the detail page. Not a publish date — guides are evergreen, updated in place.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "mainImage",
      title: "Main Image",
      type: "image",
      group: "media",
      description:
        "Ảnh hero hiển thị trên card và đầu trang chi tiết. Khuyến nghị 1600×900 trở lên. · Hero image for the card and detail page. Recommended 1600×900 or larger.",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alternative Text",
          type: "string",
          description:
            "Mô tả ngắn về ảnh — giúp SEO và screen reader. · Short description of the image — helps SEO and screen readers.",
        }),
      ],
    }),
    defineField({
      name: "relatedProducts",
      title: "Related Products",
      type: "array",
      group: "details",
      description:
        "Sản phẩm liên quan hiển thị cuối bài. · Related cruises/tours shown at the end of the guide.",
      of: [
        defineArrayMember({
          type: "reference",
          to: [{ type: "cruise" }, { type: "tour" }],
        }),
      ],
    }),
    defineField({
      name: "relatedGuides",
      title: "Related Guides",
      type: "array",
      group: "details",
      description:
        "Bài hướng dẫn khác hiển thị cuối bài. · Other guides shown at the end of this guide.",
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
        subtitle: subtitle ? `/guides/${subtitle}` : "",
        media,
      }
    },
  },
})
