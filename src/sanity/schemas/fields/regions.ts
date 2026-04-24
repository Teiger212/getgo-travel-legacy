import { defineArrayMember, defineField } from "sanity"

// Must stay in sync with `messages/{locale}.json` `explore.region_*` keys and
// `src/data/regions.ts`. Cruises populate `regions` with a single value; tours
// may carry multiple for itineraries that cross tourism areas.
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
