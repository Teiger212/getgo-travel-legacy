import { defineArrayMember, defineField, defineType } from "sanity"
import { inclusionFields } from "./fields/inclusions"
import { languageField } from "./fields/language"
import { seoFields } from "./fields/seo"

export default defineType({
  name: "tourTranslation",
  title: "Tour Translation",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "tour",
      title: "Tour",
      type: "reference",
      description:
        "Tour gốc mà bản dịch này thuộc về. Đừng đổi sau khi tạo. · Parent tour this translation belongs to. Don't change after creation.",
      to: [{ type: "tour" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Tour Name",
      type: "string",
      group: "content",
      description:
        "Tên tour hiển thị trên card và trang chi tiết. · Tour name shown on cards and the detail page.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      title: "Short Description",
      type: "text",
      group: "content",
      description:
        "Mô tả ngắn (1-2 câu) hiển thị trên card và đầu trang chi tiết. · Short description (1-2 sentences) shown on cards and at the top of the detail page.",
      rows: 3,
    }),
    defineField({
      name: "fullDescription",
      title: "Full Description",
      type: "blockContent",
      group: "content",
      description:
        "Nội dung dài trong tab Overview. Hỗ trợ định dạng rich text. · Long-form content shown in the Overview tab. Supports rich text.",
    }),
    defineField({
      name: "groupSize",
      title: "Group Size",
      type: "string",
      group: "content",
      description:
        'Sức chứa khách. Ví dụ: "2-15 travelers", "Max 40 guests". · Guest capacity. Example: "2-15 travelers", "Max 40 guests".',
    }),
    defineField({
      name: "priceNote",
      title: "Price Note",
      type: "string",
      group: "content",
      description:
        'Ghi chú giá hiển thị dưới giá trên card. Ví dụ: "per person, based on 2 travelers". · Pricing note shown under the price on cards. Example: "per person, based on 2 travelers".',
    }),
    defineField({
      name: "highlights",
      title: "Tour Highlights",
      type: "array",
      group: "content",
      description:
        "Danh sách điểm nổi bật (3-6 gạch đầu dòng). Hiển thị trên trang chi tiết. · List of highlight bullets (3-6 items). Shown on the detail page.",
      of: [defineArrayMember({ type: "string" })],
    }),
    ...inclusionFields,
    defineField({
      name: "itinerary",
      title: "Itinerary",
      type: "array",
      group: "content",
      description:
        "Lịch trình theo ngày. Số entry phải khớp với durationNights + 1 trên tour gốc. · Day-by-day itinerary. Number of entries must match durationNights + 1 on the parent tour.",
      of: [
        defineArrayMember({
          type: "object",
          name: "day",
          title: "Day",
          fields: [
            defineField({
              name: "dayNumber",
              title: "Day Number",
              type: "number",
              description:
                "Số thứ tự ngày trong lịch trình (1, 2, 3...). · Day number in the itinerary (1, 2, 3...).",
            }),
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              description:
                'Tiêu đề ngày. Ví dụ: "Arrival in Hanoi". · Day title. Example: "Arrival in Hanoi".',
            }),
            defineField({
              name: "description",
              title: "Description",
              type: "text",
              description:
                "Mô tả chi tiết của ngày (2-4 câu). · Detailed description of the day (2-4 sentences).",
              rows: 3,
            }),
            defineField({
              name: "meals",
              title: "Meals",
              type: "string",
              description:
                'Các bữa ăn đã bao gồm. Ví dụ: "Breakfast, Lunch". · Meals included. Example: "Breakfast, Lunch".',
            }),
            defineField({
              name: "accommodation",
              title: "Accommodation",
              type: "string",
              description:
                'Nơi nghỉ đêm. Ví dụ: "4-star hotel in Hanoi". · Overnight accommodation. Example: "4-star hotel in Hanoi".',
            }),
            defineField({
              name: "activities",
              title: "Activities",
              type: "array",
              description:
                "Danh sách hoạt động theo giờ trong ngày. · Timed list of activities for this day.",
              of: [
                defineArrayMember({
                  type: "object",
                  name: "activity",
                  title: "Activity",
                  fields: [
                    defineField({
                      name: "time",
                      title: "Time",
                      type: "string",
                      description:
                        'Giờ trong ngày (24h). Ví dụ: "08:00", "12:30". · Time of day (24h). Example: "08:00", "12:30".',
                    }),
                    defineField({
                      name: "activity",
                      title: "Activity",
                      type: "string",
                      description:
                        'Mô tả hoạt động. Ví dụ: "Hotel pickup in Old Quarter". · Activity description. Example: "Hotel pickup in Old Quarter".',
                    }),
                  ],
                  preview: {
                    select: { title: "time", subtitle: "activity" },
                  },
                }),
              ],
            }),
          ],
          preview: {
            select: { title: "title", dayNumber: "dayNumber" },
            prepare({ title, dayNumber }) {
              return { title: `Day ${dayNumber}: ${title || ""}` }
            },
          },
        }),
      ],
    }),
    seoFields,
  ],
  preview: {
    select: {
      title: "name",
      language: "language",
      tourName: "tour.internalName",
    },
    prepare({ title, language, tourName }) {
      return {
        title: title || tourName || "(untitled)",
        subtitle: language?.toUpperCase() || "EN",
      }
    },
  },
})
