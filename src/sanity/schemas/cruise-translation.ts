import { defineArrayMember, defineField, defineType } from "sanity"
import { inclusionFields } from "./fields/inclusions"
import { languageField } from "./fields/language"
import { seoFields } from "./fields/seo"

export default defineType({
  name: "cruiseTranslation",
  title: "Cruise Translation",
  type: "document",
  groups: [
    { name: "content", title: "Content", default: true },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "cruise",
      title: "Cruise",
      type: "reference",
      description:
        "Cruise gốc mà bản dịch này thuộc về. Đừng đổi sau khi tạo. · Parent cruise this translation belongs to. Don't change after creation.",
      to: [{ type: "cruise" }],
      validation: (rule) => rule.required(),
    }),
    languageField,
    defineField({
      name: "name",
      title: "Cruise Name",
      type: "string",
      group: "content",
      description:
        "Tên cruise hiển thị trên card và trang chi tiết. Ví dụ: Bai Tho Junk. · Cruise name shown on cards and the detail page. Example: Bai Tho Junk.",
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
      name: "groupSize",
      title: "Group Size",
      type: "string",
      group: "content",
      description:
        'Sức chứa khách. Ví dụ: "Max 40 guests", "2-15 travelers". · Guest capacity. Example: "Max 40 guests", "2-15 travelers".',
    }),
    defineField({
      name: "highlights",
      title: "Cruise Highlights",
      type: "array",
      group: "content",
      description:
        "Danh sách điểm nổi bật (3-6 gạch đầu dòng). Hiển thị trên trang chi tiết. · List of highlight bullets (3-6 items). Shown on the detail page.",
      of: [defineArrayMember({ type: "string" })],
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
      name: "itinerary",
      title: "Itinerary",
      type: "array",
      group: "content",
      description:
        "Lịch trình theo ngày. Số entry phải khớp với durationNights + 1 trên cruise gốc. · Day-by-day itinerary. Number of entries must match durationNights + 1 on the parent cruise.",
      of: [
        defineArrayMember({
          type: "object",
          name: "day",
          title: "Day",
          fields: [
            defineField({
              name: "title",
              title: "Day Title",
              type: "string",
              description:
                'Tiêu đề ngày. Ví dụ: "Ha Long Bay Exploration". · Day title. Example: "Ha Long Bay Exploration".',
            }),
            defineField({
              name: "description",
              title: "Day Description",
              type: "string",
              description: "Tóm tắt ngắn về ngày này. · Short summary of this day.",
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
                        'Giờ trong ngày. Ví dụ: "12:30". · Time of day. Example: "12:30".',
                    }),
                    defineField({
                      name: "activity",
                      title: "Activity",
                      type: "string",
                      description:
                        'Mô tả hoạt động. Ví dụ: "Welcome lunch on board". · Activity description. Example: "Welcome lunch on board".',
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
            select: { title: "title" },
          },
        }),
      ],
    }),
    defineField({
      name: "bookingFeatures",
      title: "Booking Highlights",
      type: "array",
      group: "content",
      description:
        'Các điểm nổi bật về booking (ví dụ: "Free cancellation"). Hiển thị trên trang chi tiết. · Booking highlight bullets (e.g. "Free cancellation"). Shown on the detail page.',
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "amenities",
      title: "Ship Amenities",
      type: "array",
      group: "content",
      description:
        "Tiện nghi trên tàu theo nhóm (wifi, spa, ăn uống, phòng). · Categorized ship-level amenities (wifi, spa, dining, room features).",
      of: [
        defineArrayMember({
          type: "object",
          name: "amenityCategory",
          title: "Amenity Category",
          fields: [
            defineField({
              name: "category",
              title: "Category",
              type: "string",
              description:
                'Tên nhóm tiện nghi. Ví dụ: "Dining", "Wellness". · Amenity category name. Example: "Dining", "Wellness".',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "items",
              title: "Items",
              type: "array",
              description: "Các tiện nghi trong nhóm này. · Items within this category.",
              of: [defineArrayMember({ type: "string" })],
            }),
          ],
          preview: {
            select: { title: "category", items: "items" },
            prepare({ title, items }) {
              return {
                title: title || "Category",
                subtitle: items ? `${items.length} items` : "No items",
              }
            },
          },
        }),
      ],
    }),
    ...inclusionFields,
    defineField({
      name: "cabinTypes",
      title: "Cabin Types",
      type: "array",
      group: "content",
      description:
        "Các loại cabin trên tàu (Deluxe, Suite...). Mỗi loại có ảnh, giá, tiện nghi riêng. · Cabin types on the ship (Deluxe, Suite...). Each has its own photo, price, and amenities.",
      of: [
        defineArrayMember({
          type: "object",
          name: "cabin",
          title: "Cabin",
          fields: [
            defineField({
              name: "name",
              title: "Cabin Name",
              type: "string",
              description:
                'Tên loại cabin. Ví dụ: "Deluxe Balcony". · Cabin type name. Example: "Deluxe Balcony".',
            }),
            defineField({
              name: "slug",
              title: "Slug",
              type: "slug",
              description:
                "Tự sinh từ tên cabin. Đừng sửa tay. · Auto-generated from cabin name. Don't edit manually.",
              options: { source: "name" },
            }),
            defineField({
              name: "subtitle",
              title: "Subtitle",
              type: "string",
              description:
                'Phụ đề ngắn dưới tên. Ví dụ: "Ocean view with private balcony". · Short subtitle under the name. Example: "Ocean view with private balcony".',
            }),
            defineField({
              name: "image",
              title: "Image",
              type: "image",
              description:
                "Ảnh cabin. Dùng ảnh landscape chất lượng cao. · Cabin photo. Use a high-quality landscape image.",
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
              name: "description",
              title: "Description",
              type: "text",
              description: "Mô tả cabin (1-2 câu). · Cabin description (1-2 sentences).",
            }),
            defineField({
              name: "size",
              title: "Size",
              type: "string",
              description: 'Diện tích cabin. Ví dụ: "30 sqm". · Cabin size. Example: "30 sqm".',
            }),
            defineField({
              name: "price",
              title: "Price (USD)",
              type: "number",
              description:
                "Giá cabin bằng USD, mỗi người. Để 0 sẽ ẩn giá. · Cabin price in USD, per person. Set to 0 to hide price.",
            }),
            defineField({
              name: "amenities",
              title: "Amenities",
              type: "array",
              description: "Tiện nghi trong cabin. · In-cabin amenities.",
              of: [defineArrayMember({ type: "string" })],
            }),
            defineField({
              name: "bedType",
              title: "Bed Type",
              type: "string",
              description:
                'Loại giường. Ví dụ: "Double/twin", "King bed". · Bed configuration. Example: "Double/twin", "King bed".',
            }),
            defineField({
              name: "viewType",
              title: "View Type",
              type: "string",
              description:
                'View từ cabin. Ví dụ: "Ocean view", "Garden view". · View from the cabin. Example: "Ocean view", "Garden view".',
            }),
            defineField({
              name: "hasBalcony",
              title: "Has Balcony",
              type: "boolean",
              description:
                "Bật nếu cabin có ban công riêng. · Toggle on if the cabin has a private balcony.",
            }),
            defineField({
              name: "maxOccupancy",
              title: "Max Occupancy",
              type: "number",
              description: "Số khách tối đa trong cabin. · Maximum guests the cabin can hold.",
            }),
          ],
          preview: {
            select: { title: "name", subtitle: "subtitle" },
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
      cruiseName: "cruise.internalName",
    },
    prepare({ title, language, cruiseName }) {
      return {
        title: title || cruiseName || "(untitled)",
        subtitle: language?.toUpperCase() || "EN",
      }
    },
  },
})
