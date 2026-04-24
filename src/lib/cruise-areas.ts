// The Sanity `cruiseArea` field stores human-readable English strings like
// "Ha Long Bay"; the URL slug is the kebab-cased equivalent.
export interface CruiseArea {
  slug: string
  /** Exact value stored in Sanity `cruiseArea` field. */
  sanityValue: string
  /** i18n key suffix for title/description in `cruiseAreas` namespace. */
  i18nKey: string
}

export const CRUISE_AREAS: CruiseArea[] = [
  { slug: "ha-long-bay", sanityValue: "Ha Long Bay", i18nKey: "haLongBay" },
  { slug: "lan-ha-bay", sanityValue: "Lan Ha Bay", i18nKey: "lanHaBay" },
  { slug: "bai-tu-long-bay", sanityValue: "Bai Tu Long Bay", i18nKey: "baiTuLongBay" },
  { slug: "mekong-delta", sanityValue: "Mekong Delta", i18nKey: "mekongDelta" },
]

export function getCruiseAreaBySlug(slug: string): CruiseArea | undefined {
  return CRUISE_AREAS.find((a) => a.slug === slug)
}

export function getCruiseAreaBySanityValue(sanityValue: string): CruiseArea | undefined {
  return CRUISE_AREAS.find((a) => a.sanityValue === sanityValue)
}

export const CRUISE_AREA_SLUGS = CRUISE_AREAS.map((a) => a.slug)
