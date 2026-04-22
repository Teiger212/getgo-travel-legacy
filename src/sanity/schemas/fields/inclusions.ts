import { defineArrayMember, defineField } from "sanity"

export const inclusionFields = [
  defineField({
    name: "includes",
    title: "What's Included",
    type: "array",
    group: "content",
    description:
      "Danh sách những gì đã bao gồm trong giá. Chọn từ danh sách có sẵn. Đừng tạo giá trị mới — phá filter. · List what's included in the price. Pick from the known list. Don't invent new values — breaks filtering.",
    of: [defineArrayMember({ type: "string" })],
  }),
  defineField({
    name: "excludes",
    title: "What's Not Included",
    type: "array",
    group: "content",
    description:
      "Danh sách những gì KHÔNG bao gồm (bay, visa, tip...). Chọn từ danh sách có sẵn. · List what's NOT included (flights, visa, tips...). Pick from the known list.",
    of: [defineArrayMember({ type: "string" })],
  }),
]
