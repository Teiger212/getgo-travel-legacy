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
  description:
    "Ngôn ngữ của bản dịch này. Đừng đổi sau khi tạo. · Language of this translation. Don't change after creation.",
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
