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
      to: [{ type: "teamMember" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Name",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "role",
      title: "Role",
      type: "string",
    }),
    defineField({
      name: "bio",
      title: "Bio",
      type: "text",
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
