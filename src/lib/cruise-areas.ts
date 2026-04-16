/**
 * Cruise area definitions — maps URL slugs to Sanity `cruiseArea` enum values.
 *
 * Used by programmatic SEO pages (`/cruises/area/[area]`) and the sitemap.
 * The Sanity field stores human-readable English strings like "Ha Long Bay";
 * URL slugs are kebab-cased equivalents for clean URLs.
 */

export interface CruiseArea {
  /** URL slug used in `/cruises/area/[slug]` */
  slug: string
  /** Exact value stored in Sanity `cruiseArea` field */
  sanityValue: string
  /** i18n key suffix for title/description in `cruiseAreas` namespace */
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

/** All valid area slugs — used by generateStaticParams. */
export const CRUISE_AREA_SLUGS = CRUISE_AREAS.map((a) => a.slug)
