import type {
  BLOG_POST_BY_SLUG_QUERY_RESULT,
  BLOG_POSTS_QUERY_RESULT,
  CRUISE_BY_SLUG_QUERY_RESULT,
  FEATURED_EXTERNAL_REVIEWS_QUERY_RESULT,
  FEATURED_TESTIMONIALS_QUERY_RESULT,
  SITE_SETTINGS_QUERY_RESULT,
  TEAM_MEMBERS_QUERY_RESULT,
  TOUR_BY_SLUG_QUERY_RESULT,
} from "./types.generated"

/* ─── Query-derived type aliases ──────────────────────────────── */

// Detail types: extract the "full" branch from coalesce unions (the branch with translated fields)
export type SanityCruise = Extract<
  NonNullable<CRUISE_BY_SLUG_QUERY_RESULT>,
  { description: unknown }
>

export type SanityTour = Extract<NonNullable<TOUR_BY_SLUG_QUERY_RESULT>, { description: unknown }>

// Blog posts use coalesce unions — extract the branch with translated fields (has seo field)
export type SanityBlogPost = Extract<NonNullable<BLOG_POST_BY_SLUG_QUERY_RESULT>, { seo: unknown }>

// Blog list item type (from BLOG_POSTS_QUERY) — extract the branch with translated fields (has readTime field)
export type SanityBlogPostListItem = Extract<BLOG_POSTS_QUERY_RESULT[number], { readTime: unknown }>

export type SanityTeamMember = Extract<
  TEAM_MEMBERS_QUERY_RESULT[number],
  { name: string; role: unknown }
>

export type SanityTestimonial = Extract<
  FEATURED_TESTIMONIALS_QUERY_RESULT[number],
  { text: unknown }
>

export type SanityExternalReview = FEATURED_EXTERNAL_REVIEWS_QUERY_RESULT[number]

export type SanitySiteSettings = NonNullable<SITE_SETTINGS_QUERY_RESULT>

/* ─── Hand-written types (not derivable from queries) ─────────── */

export interface SanityImage {
  _type: "image"
  asset: { _ref: string; _type: "reference" }
  hotspot?: { x: number; y: number; height: number; width: number }
  crop?: { top: number; bottom: number; left: number; right: number }
  alt?: string
}

/* ─── BaseProduct discriminated union ─────────────────────────── */

interface BaseProductFields {
  _id: string
  slug: string
  name: string
  description?: string | null
  image?: SanityImage | null
  lqip?: string | null
  rating?: number | null
  reviewCount?: number | null
  regions?: string[] | null
  isFeatured?: boolean | null
  /** Canonical badge enum ID (e.g. "bestSeller"). See src/sanity/schemas/fields/badge.ts for values. Display resolved via badge.* i18n keys. */
  badge?: string | null
  /** Audience segment tags. Language-agnostic IDs; display strings come from bestFor_* i18n keys. Lives on parent doc post-refactor. */
  bestFor?: string[] | null
  /** Canonical trip length in days. Used for filter/sort. */
  durationDays?: number | null
  /** Optional overnight count used by the formatter for "X Days / Y Nights" display. */
  durationNights?: number | null
  /** Localized group size display (e.g. "2-15 travelers", "Max 40 guests"). Lives on translation docs. */
  groupSize?: string | null
}

interface CruiseProduct extends BaseProductFields {
  type: "cruise"
  startingPrice?: number | null
  /** Specific embarkation area for the cruise (e.g. "Lan Ha Bay", "Mekong Delta"). Neutral term — covers bays AND the Mekong river delta. Cruise-specific display. */
  cruiseArea?: string | null
}

interface TourProduct extends BaseProductFields {
  type: "tour"
  startingPrice?: number | null
}

export type BaseProduct = CruiseProduct | TourProduct
