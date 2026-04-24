import type {
  BLOG_POST_BY_SLUG_QUERY_RESULT,
  BLOG_POSTS_QUERY_RESULT,
  CRUISE_BY_SLUG_QUERY_RESULT,
  FEATURED_EXTERNAL_REVIEWS_QUERY_RESULT,
  FEATURED_TESTIMONIALS_QUERY_RESULT,
  MainImage,
  SITE_SETTINGS_QUERY_RESULT,
  TEAM_MEMBERS_QUERY_RESULT,
  TOUR_BY_SLUG_QUERY_RESULT,
} from "./types.generated"

export type { MainImage }

// Extract the "full" branch from coalesce unions (the branch with translated fields)
export type SanityCruise = Extract<
  NonNullable<CRUISE_BY_SLUG_QUERY_RESULT>,
  { description: unknown }
>

export type SanityTour = Extract<NonNullable<TOUR_BY_SLUG_QUERY_RESULT>, { description: unknown }>

export type SanityBlogPost = Extract<NonNullable<BLOG_POST_BY_SLUG_QUERY_RESULT>, { seo: unknown }>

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

export interface SanityImage {
  _type: "image"
  asset: { _ref: string; _type: "reference" }
  hotspot?: { x: number; y: number; height: number; width: number }
  crop?: { top: number; bottom: number; left: number; right: number }
  alt?: string
}
