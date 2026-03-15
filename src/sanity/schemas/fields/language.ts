import { defineField } from "sanity"

export const SUPPORTED_LANGUAGES = [
  { id: "en", title: "English" },
  { id: "vi", title: "Tiếng Việt" },
  { id: "zh", title: "中文" },
  { id: "ko", title: "한국어" },
  { id: "ja", title: "日本語" },
] as const

export const languageField = defineField({
  name: "language",
  title: "Language",
  type: "string",
  options: {
    list: SUPPORTED_LANGUAGES.map(({ id, title }) => ({
      title,
      value: id,
    })),
    layout: "radio",
    direction: "horizontal",
  },
  initialValue: "en",
  validation: (rule) => rule.required(),
})
