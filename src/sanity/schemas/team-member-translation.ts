import { defineField, defineType } from "sanity"
import { languageField } from "./fields/language"

export default defineType({
  name: "teamMemberTranslation",
  title: "Team Member Translation",
  type: "document",
  fields: [
    defineField({
      name: "teamMember",
      title: "Team Member",
      type: "reference",
      description:
        "Thành viên gốc mà bản dịch này thuộc về. Đừng đổi sau khi tạo. · Parent team member this translation belongs to. Don't change after creation.",
      to: [{ type: "teamMember" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      description:
        "Tên thành viên hiển thị trên trang About. · Team member name shown on the About page.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "role",
      title: "Role",
      type: "string",
      description:
        "Chức vụ. Ví dụ: 'Founder', 'Guide Lead'. · Role/title. Example: 'Founder', 'Guide Lead'.",
    }),
    defineField({
      name: "bio",
      title: "Bio",
      type: "text",
      description: "Tiểu sử ngắn (2-4 câu). · Short bio (2-4 sentences).",
      rows: 4,
    }),
  ],
  preview: {
    select: {
      title: "name",
      language: "language",
      memberName: "teamMember.internalName",
    },
    prepare({ title, language, memberName }) {
      return {
        title: title || memberName || "(untitled)",
        subtitle: language?.toUpperCase() || "EN",
      }
    },
  },
})
