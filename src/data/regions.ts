export interface TourismRegion {
  id: string
  /** Province IDs from @svg-maps/vietnam that belong to this region. */
  provinceIds: string[]
  href: string
  image: string
}

// Translation keys: explore.region_{id}, explore.region_{id}_desc
export const tourismRegions: TourismRegion[] = [
  {
    id: "halong",
    provinceIds: ["quangninh"],
    href: "/tours/region/halong",
    image: "/images/regions/halong.jpg",
  },
  {
    id: "hanoi",
    provinceIds: ["hanoi", "haiduong", "haiphong", "bacninh", "hungyen", "vinhphuc"],
    href: "/tours/region/hanoi",
    image: "/images/regions/hanoi.jpg",
  },
  {
    id: "sapa",
    provinceIds: ["laocai", "laichau", "yenbai", "sonla", "dienbien"],
    href: "/tours/region/sapa",
    image: "/images/regions/sapa.jpg",
  },
  {
    id: "northeast",
    provinceIds: ["caobang", "backan", "langson", "thainguyen", "hagiang", "tuyenquang", "phutho"],
    href: "/tours/region/northeast",
    image: "/images/regions/northeast.jpg",
  },
  {
    id: "ninhbinh",
    provinceIds: ["ninhbinh", "hanam", "namdinh", "thaibinh", "thanhhoa"],
    href: "/tours/region/ninhbinh",
    image: "/images/regions/ninhbinh.jpg",
  },
  {
    id: "hue",
    provinceIds: ["tthue", "quangtri", "quangbinh", "hatinh", "nghean"],
    href: "/tours/region/hue",
    image: "/images/regions/hue.jpg",
  },
  {
    id: "hoian",
    provinceIds: ["quangnam", "danang", "quangngai"],
    href: "/tours/region/hoian",
    image: "/images/regions/hoian.jpg",
  },
  {
    id: "centralHighlands",
    provinceIds: ["daklak", "daknong", "gialai", "kontum", "lamdong"],
    href: "/tours/region/centralHighlands",
    image: "/images/regions/central-highlands.jpg",
  },
  {
    id: "southCoast",
    provinceIds: ["khanhhoa", "binhdinh", "phuyen", "ninhthuan", "binhthuan"],
    href: "/tours/region/southCoast",
    image: "/images/regions/south-coast.jpg",
  },
  {
    id: "hochiminh",
    provinceIds: ["hcm", "binhduong", "dongnai", "baria", "tayninh", "binhphuoc", "longan"],
    href: "/tours/region/hochiminh",
    image: "/images/regions/hochiminh.jpg",
  },
  {
    id: "mekong",
    provinceIds: [
      "cantho",
      "angiang",
      "kiengiang",
      "dongthap",
      "bentre",
      "tiengiang",
      "vinhlong",
      "travinh",
      "soctrang",
      "baclieu",
      "camau",
      "haugiang",
    ],
    href: "/tours/region/mekong",
    image: "/images/regions/mekong.jpg",
  },
]

export const northRegionIds = new Set(["halong", "hanoi", "sapa", "northeast", "ninhbinh"])
export const centralRegionIds = new Set(["hue", "hoian", "centralHighlands", "southCoast"])
export const southRegionIds = new Set(["hochiminh", "mekong"])

export const provinceToRegion: Record<string, string> = {}
for (const region of tourismRegions) {
  for (const pid of region.provinceIds) {
    provinceToRegion[pid] = region.id
  }
}
