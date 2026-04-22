import { defineArrayMember, defineField } from "sanity"

export const mediaFields = [
  defineField({
    name: "mainImage",
    title: "Main Image",
    type: "image",
    group: "media",
    description:
      "Ảnh chính hiển thị trên card và đầu trang chi tiết. Dùng ảnh landscape chất lượng cao. · Main image shown on cards and at the top of the detail page. Use a high-quality landscape photo.",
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
    name: "gallery",
    title: "Gallery",
    type: "array",
    group: "media",
    description:
      "Ảnh phụ hiển thị trong trang chi tiết. Khoảng 6-12 ảnh là đẹp nhất. · Additional photos shown on the detail page. 6-12 images works best.",
    of: [
      defineArrayMember({
        type: "image",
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
  }),
]
