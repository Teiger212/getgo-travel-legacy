import { centralRegionIds, northRegionIds, provinceToRegion, southRegionIds } from "@/data/regions"

export type SectionId = "north" | "central" | "south"

const northProvinces = new Set([
  "hagiang",
  "caobang",
  "laocai",
  "laichau",
  "dienbien",
  "sonla",
  "yenbai",
  "tuyenquang",
  "backan",
  "langson",
  "bacgiang",
  "thainguyen",
  "phutho",
  "vinhphuc",
  "hanoi",
  "bacninh",
  "haiduong",
  "haiphong",
  "hungyen",
  "hanam",
  "namdinh",
  "thaibinh",
  "ninhbinh",
  "hoabinh",
  "quangninh",
])

const centralProvinces = new Set([
  "thanhhoa",
  "nghean",
  "hatinh",
  "quangbinh",
  "quangtri",
  "tthue",
  "danang",
  "quangnam",
  "quangngai",
  "binhdinh",
  "phuyen",
  "khanhhoa",
  "ninhthuan",
  "binhthuan",
  "kontum",
  "gialai",
  "daklak",
  "daknong",
  "lamdong",
  "hoangsa",
])

const southProvinces = new Set([
  "hcm",
  "binhduong",
  "dongnai",
  "baria",
  "tayninh",
  "binhphuoc",
  "longan",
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
  "truongsa",
])

export const sectionProvinces: Record<SectionId, Set<string>> = {
  north: northProvinces,
  central: centralProvinces,
  south: southProvinces,
}

export const sectionRegionIds: Record<SectionId, Set<string>> = {
  north: northRegionIds,
  central: centralRegionIds,
  south: southRegionIds,
}

export const sectionViewBox: Record<SectionId, string> = {
  north: "-10 -10 330 200",
  central: "125 140 260 575",
  south: "80 620 195 195",
}

export const sectionIslandInset: Partial<
  Record<
    SectionId,
    { id: string; label: string; srcBox: string; x: number; y: number; size: number }
  >
> = {
  central: { id: "hoangsa", label: "Hoang Sa", srcBox: "520 370 110 85", x: 320, y: 150, size: 65 },
  south: {
    id: "truongsa",
    label: "Truong Sa",
    srcBox: "370 635 455 245",
    x: 225,
    y: 745,
    size: 49,
  },
}

export const sectionSegmentKey: Record<SectionId, string> = {
  north: "vietnam-north-outlined",
  central: "vietnam-central-outlined",
  south: "vietnam-south-outlined",
}

export const sectionLabelKey: Record<SectionId, string> = {
  north: "mapNorth",
  central: "mapCentral",
  south: "mapSouth",
}

export const sectionAriaKey: Record<SectionId, string> = {
  north: "mapNorthLabel",
  central: "mapCentralLabel",
  south: "mapSouthLabel",
}

export const regionColors: Record<string, { fill: string; hover: string }> = {
  halong: { fill: "#99f6e4", hover: "#5eead4" },
  hanoi: { fill: "#fde68a", hover: "#fcd34d" },
  sapa: { fill: "#a7f3d0", hover: "#6ee7b7" },
  northeast: { fill: "#fecaca", hover: "#fca5a5" },
  ninhbinh: { fill: "#bfdbfe", hover: "#93bbfd" },
  hue: { fill: "#c7d2fe", hover: "#a5b4fc" },
  hoian: { fill: "#fbcfe8", hover: "#f9a8d4" },
  centralHighlands: { fill: "#d9f99d", hover: "#bef264" },
  southCoast: { fill: "#e9d5ff", hover: "#d8b4fe" },
  hochiminh: { fill: "#fed7aa", hover: "#fdba74" },
  mekong: { fill: "#a5f3fc", hover: "#67e8f9" },
}

export const defaultColor = { fill: "#e5e7eb", hover: "#d1d5db" }

export function getFill(provinceId: string, hoveredRegion: string | null) {
  const regionId = provinceToRegion[provinceId]
  if (!regionId) return defaultColor.fill
  const colors = regionColors[regionId] ?? defaultColor
  return hoveredRegion === regionId ? colors.hover : colors.fill
}

export interface SvgMapLocation {
  id: string
  name: string
  path: string
}

export const sectionOrder: SectionId[] = ["north", "central", "south"]
