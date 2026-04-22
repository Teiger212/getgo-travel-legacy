import { defineArrayMember, defineField } from "sanity"
import { BADGE_OPTIONS } from "./badge"
import { BEST_FOR_OPTIONS } from "./best-for"
import { mediaFields } from "./media"
import { regionsField } from "./regions"
import { slugField } from "./slug"

/**
 * Shared parent-doc fields for cruise and tour schemas.
 * `docType` controls slug uniqueness check per document type.
 * `bestFor` lives on parent (not translation) — tag IDs are language-agnostic,
 * display strings resolved via bestFor_* i18n keys.
 */
export function sharedProductFields(docType: "cruise" | "tour") {
  return [
    defineField({
      name: "internalName",
      title: "Internal Name",
      type: "string",
      group: "details",
      description:
        "Tên nội bộ để nhận biết trong Studio — không hiển thị trên site. · Internal name for Studio identification — not shown on the site. Translations hold the localized name.",
      validation: (rule) => rule.required(),
    }),
    slugField(docType),
    regionsField,
    defineField({
      name: "durationDays",
      title: "Duration (Days)",
      type: "number",
      group: "details",
      description:
        "Số ngày của chuyến đi. Dùng cho filter/sort. Cruise tính là (durationNights ?? 0) + 1. · Trip length in days. Used for filtering and sorting. For cruises, derive as (durationNights ?? 0) + 1.",
      validation: (rule) => rule.required().min(1).max(90),
    }),
    defineField({
      name: "rating",
      title: "Rating",
      type: "number",
      group: "details",
      description: "Điểm đánh giá từ 0 đến 5 (ví dụ: 4.8). · Rating from 0 to 5 (e.g. 4.8).",
      validation: (rule) => rule.min(0).max(5),
    }),
    defineField({
      name: "reviewCount",
      title: "Review Count",
      type: "number",
      group: "details",
      description:
        "Tổng số đánh giá. Hiển thị cạnh ngôi sao trên card. · Total number of reviews. Shown next to the star rating on cards.",
    }),
    defineField({
      name: "isFeatured",
      title: "Featured",
      type: "boolean",
      group: "details",
      description:
        "Đánh dấu sản phẩm nổi bật — sẽ lên đầu danh sách và mục featured. · Mark as an editorially featured pick — surfaces in /explore featured sections and sorts to the top of listing pages.",
      initialValue: false,
    }),
    defineField({
      name: "badge",
      title: "Badge",
      type: "string",
      group: "details",
      description:
        "Huy hiệu hiển thị trên card (chỉ chọn 1). Chọn từ danh sách có sẵn. Đừng tạo giá trị mới — phá filter. · Single editorial badge shown on the card corner (pick AT MOST ONE). Pick from the known list. Don't invent new values — breaks filtering.",
      options: {
        list: BADGE_OPTIONS,
      },
    }),
    defineField({
      name: "bestFor",
      title: "Best For",
      type: "array",
      group: "details",
      description:
        "Phân loại đối tượng (cặp đôi, gia đình...). Chọn từ danh sách có sẵn. Đừng tạo giá trị mới — phá filter. · Audience segment tags. Pick from the known list. Don't invent new values — breaks filtering.",
      of: [defineArrayMember({ type: "string" })],
      options: {
        list: BEST_FOR_OPTIONS,
      },
    }),
    defineField({
      name: "price",
      title: "Starting Price (USD)",
      type: "number",
      group: "details",
      description:
        "Giá khởi điểm bằng USD, mỗi người. Hiển thị trên card với 'From $X'. · Starting price in USD, per person. Shown on cards as 'From $X'.",
    }),
    ...mediaFields,
  ]
}
