import { defineArrayMember, defineField } from "sanity"

/**
 * Shared tourism region options used by both cruise and tour schemas.
 *
 * Cruises populate `regions` with a single value (always `["halong"]` or `["mekong"]`)
 * to support cross-product region filtering (EXPL-02). Tours support multi-region
 * entries for itineraries that cross tourism areas.
 *
 * Keep this list in sync with `messages/{locale}.json` `explore.region_*` keys
 * and with `src/data/regions.ts`.
 */
export const REGION_OPTIONS: Array<{ title: string; value: string }> = [
  { title: "Ha Long Bay", value: "halong" },
  { title: "Hanoi", value: "hanoi" },
  { title: "Sapa & Northwest", value: "sapa" },
  { title: "Ninh Binh", value: "ninhbinh" },
  { title: "Hue & Central", value: "hue" },
  { title: "Hoi An & Da Nang", value: "hoian" },
  { title: "Central Highlands", value: "centralHighlands" },
  { title: "Nha Trang & the South Coast", value: "southCoast" },
  { title: "Ho Chi Minh City", value: "hochiminh" },
  { title: "Mekong Delta", value: "mekong" },
  { title: "Cao Bang & the Northeast", value: "northeast" },
]

export const regionsField = defineField({
  name: "regions",
  title: "Regions",
  type: "array",
  group: "details",
  of: [
    defineArrayMember({
      type: "string",
      options: { list: REGION_OPTIONS },
    }),
  ],
  description:
    "Chọn vùng cho tour/cruise. Để trống nếu là multi-region. · Pick the region for the tour/cruise. Leave empty if multi-region.",
})
