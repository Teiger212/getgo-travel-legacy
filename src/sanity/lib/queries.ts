import { defineQuery } from "next-sanity"

// ---------------------------------------------------------------------------
// TRANSLATION FALLBACK PATTERN
// ---------------------------------------------------------------------------
// All parent+child content types (cruise, tour, teamMember, testimonial) use:
//
//   ...coalesce(
//     *[_type == "{childType}" && {parentType}._ref == ^._id && language == $language][0] { fields },
//     *[_type == "{childType}" && {parentType}._ref == ^._id && language == "en"][0] { fields }
//   )
//
// This resolves: requested locale → English fallback → parent fields.
// Paginated tour queries still use translationJoin() for dynamic string building.
// All other queries use defineQuery() with inlined fragments for type generation.
// ---------------------------------------------------------------------------

/** Reusable translation subquery — used only by paginated tour queries (dynamic string building). */
function translationJoin(childType: string, parentRef: string, fields: string): string {
  return `...coalesce(
    *[_type == "${childType}" && ${parentRef}._ref == ^._id && language == $language][0] { ${fields} },
    *[_type == "${childType}" && ${parentRef}._ref == ^._id && language == "en"][0] { ${fields} },
    { "name": internalName }
  )`
}

// ---------------------------------------------------------------------------
// Cruises — parent (cruise) + child (cruiseTranslation)
// ---------------------------------------------------------------------------

// Cruise list translation fields — inlined verbatim in each query below
// (CRUISES_QUERY, FEATURED_CRUISES_QUERY, CRUISE_BY_SLUG_QUERY,
// RELATED_CRUISES_QUERY). Keep in sync when editing any one projection:
//
//   name, description, badge, groupSize, highlights, bestFor
//
// These can't be extracted into a shared const because defineQuery() needs
// a string literal for TypeGen to statically analyze the query. The tour
// queries take a different route via translationSubquery() + raw template
// strings, see below.

export const CRUISES_QUERY =
  defineQuery(`*[_type == "cruise"] | order(isFeatured desc, internalName asc) {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, launchYear, cabinCount, durationDays, durationNights, price, rating, reviewCount, isFeatured,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { name, description, badge, groupSize, highlights, bestFor },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { name, description, badge, groupSize, highlights, bestFor },
    { "name": internalName }
  )
}`)

export const FEATURED_CRUISES_QUERY =
  defineQuery(`*[_type == "cruise" && isFeatured == true] | order(internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, durationDays, durationNights, price, rating, reviewCount,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { name, description, badge, groupSize, highlights, bestFor },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { name, description, badge, groupSize, highlights, bestFor },
    { "name": internalName }
  )
}`)

export const CRUISE_BY_SLUG_QUERY = defineQuery(`*[_type == "cruise" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  gallery[]{ ..., "lqip": asset->metadata.lqip },
  cruiseArea, regions, launchYear, cabinCount, durationDays, durationNights, price, rating, reviewCount, isFeatured,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] {
      name, description, badge, groupSize, highlights, fullDescription,
      itinerary[]{ title, description, activities },
      bookingFeatures,
      amenities[]{ category, items },
      includes, excludes, bestFor,
      cabinTypes[]{ ..., bedType, viewType, hasBalcony, maxOccupancy, "imageLqip": image.asset->metadata.lqip }, seo
    },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] {
      name, description, badge, groupSize, highlights, fullDescription,
      itinerary[]{ title, description, activities },
      bookingFeatures,
      amenities[]{ category, items },
      includes, excludes, bestFor,
      cabinTypes[]{ ..., bedType, viewType, hasBalcony, maxOccupancy, "imageLqip": image.asset->metadata.lqip }, seo
    }
  )
}`)

export const CRUISE_SLUGS_QUERY = defineQuery(
  `*[_type == "cruise"] { "slug": slug.current, _updatedAt }`,
)

// ---------------------------------------------------------------------------
// Blog — parent (blogPost) + child (blogPostTranslation)
// ---------------------------------------------------------------------------

export const BLOG_POSTS_QUERY =
  defineQuery(`*[_type == "blogPost"] | order(featured desc, publishedAt desc) {
  _id, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured, regions,
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { title, excerpt, readTime },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { title, excerpt, readTime },
    { "title": internalName }
  )
}`)

export const BLOG_POST_BY_SLUG_QUERY =
  defineQuery(`*[_type == "blogPost" && slug.current == $slug][0] {
  _id, _updatedAt, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured, regions,
  relatedProducts[]->{ _type, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { name, description },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { name, description },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { name, description },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { name, description },
      { "name": internalName }
    )
  },
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    bio, credentials,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { title, excerpt, body, readTime, seo },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { title, excerpt, body, readTime, seo },
    { "title": internalName }
  )
}`)

export const BLOG_SLUGS_QUERY = defineQuery(
  `*[_type == "blogPost"] { "slug": slug.current, _updatedAt }`,
)

// ---------------------------------------------------------------------------
// Team Members — parent (teamMember) + child (teamMemberTranslation)
// ---------------------------------------------------------------------------

export const TEAM_MEMBERS_QUERY =
  defineQuery(`*[_type == "teamMember"] | order(order asc, internalName asc) {
  _id, photo, "photoLqip": photo.asset->metadata.lqip,
  ...coalesce(
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == $language][0] { name, role, bio },
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == "en"][0] { name, role, bio },
    { "name": internalName, "role": null, "bio": null }
  )
}`)

// ---------------------------------------------------------------------------
// Testimonials — parent (testimonial) + child (testimonialTranslation)
// ---------------------------------------------------------------------------

export const FEATURED_TESTIMONIALS_QUERY =
  defineQuery(`*[_type == "testimonial" && featured == true] | order(order asc, internalName asc) {
  _id, rating,
  ...coalesce(
    *[_type == "testimonialTranslation" && testimonial._ref == ^._id && language == $language][0] { name, text },
    *[_type == "testimonialTranslation" && testimonial._ref == ^._id && language == "en"][0] { name, text },
    { "name": internalName, "text": "" }
  )
}`)

// ---------------------------------------------------------------------------
// External Reviews — flat type (no translations)
// ---------------------------------------------------------------------------

export const FEATURED_EXTERNAL_REVIEWS_QUERY =
  defineQuery(`*[_type == "externalReview" && featured == true] | order(order asc, reviewerName asc) {
  _id, platform, reviewerName, rating, text, reviewDate, platformUrl
}`)

// ---------------------------------------------------------------------------
// Tours — parent (tour) + child (tourTranslation)
// ---------------------------------------------------------------------------

const translationSubquery = (fields: string) => translationJoin("tourTranslation", "tour", fields)

// Tour list fields shared by paginated queries (dynamic string building).
// IMPORTANT: keep in sync with TOURS_QUERY below — they must match but can't
// share a constant because defineQuery() requires a string literal for TypeGen.
const TOUR_LIST_TRANSLATION_FIELDS = "name, description, badge, groupSize, highlights, bestFor"
const TOURS_LIST_FIELDS = `_id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType, ${translationSubquery(TOUR_LIST_TRANSLATION_FIELDS)}`

// Fields mirror TOURS_LIST_FIELDS above — duplicated for defineQuery()/TypeGen.
export const TOURS_QUERY =
  defineQuery(`*[_type == "tour"] | order(isFeatured desc, durationDays asc, internalName asc) {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { name, description, badge, groupSize, highlights, bestFor },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { name, description, badge, groupSize, highlights, bestFor },
    { "name": internalName }
  )
}`)

// Note: These use raw template strings (not groq``) because groq tagged
// templates don't support numeric interpolation for pagination slicing.
export function toursPaginatedQuery(start: number, end: number) {
  return `*[_type == "tour"] | order(isFeatured desc, durationDays asc, internalName asc) [${start}..${end}] { ${TOURS_LIST_FIELDS} }`
}

export const TOURS_COUNT_QUERY = defineQuery(`count(*[_type == "tour"])`)

export function toursPaginatedByRegionQuery(start: number, end: number) {
  return `*[_type == "tour" && $region in regions] | order(isFeatured desc, price asc, internalName asc) [${start}..${end}] { ${TOURS_LIST_FIELDS} }`
}

export const TOURS_COUNT_BY_REGION_QUERY = defineQuery(
  `count(*[_type == "tour" && $region in regions])`,
)

export const FEATURED_TOURS_QUERY =
  defineQuery(`*[_type == "tour" && isFeatured == true] | order(internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, durationNights, price, rating, reviewCount, regions, countries,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { name, description, badge, groupSize, highlights, bestFor },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { name, description, badge, groupSize, highlights, bestFor },
    { "name": internalName }
  )
}`)

export const TOUR_BY_SLUG_QUERY = defineQuery(`*[_type == "tour" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, gallery[]{ ..., "lqip": asset->metadata.lqip },
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { name, description, fullDescription, badge, groupSize, priceNote, highlights, includes, excludes, itinerary, bestFor, seo },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { name, description, fullDescription, badge, groupSize, priceNote, highlights, includes, excludes, itinerary, bestFor, seo },
    { "name": internalName }
  )
}`)

export const TOUR_SLUGS_QUERY = defineQuery(
  `*[_type == "tour"] { "slug": slug.current, _updatedAt }`,
)

// ---------------------------------------------------------------------------
// Related Products — for detail page "You Might Also Like" sections
// ---------------------------------------------------------------------------

export const RELATED_CRUISES_QUERY =
  defineQuery(`*[_type == "cruise" && slug.current != $slug] | order(isFeatured desc, internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, durationDays, durationNights, price, rating, reviewCount,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { name, description, badge, groupSize, highlights, bestFor },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { name, description, badge, groupSize, highlights, bestFor },
    { "name": internalName }
  )
}`)

export const RELATED_TOURS_QUERY =
  defineQuery(`*[_type == "tour" && slug.current != $slug && ($region == "" || $region in regions)] | order(isFeatured desc, durationDays asc, internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { name, description, badge, groupSize, highlights, bestFor },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { name, description, badge, groupSize, highlights, bestFor },
    { "name": internalName }
  )
}`)

// ---------------------------------------------------------------------------
// Site Settings
// ---------------------------------------------------------------------------

export const SITE_SETTINGS_QUERY = defineQuery(`coalesce(
  *[_type == "siteSettings" && _id == "siteSettings-" + $language][0],
  *[_type == "siteSettings" && _id == "siteSettings-en"][0],
  *[_type == "siteSettings" && _id == "siteSettings"][0]
) {
  heroHeadline, heroSubheadline, heroImage, "heroLqip": heroImage.asset->metadata.lqip,
  ogImage, aboutImage, "aboutLqip": aboutImage.asset->metadata.lqip, cruisePlaceholderImage, "cruisePlaceholderLqip": cruisePlaceholderImage.asset->metadata.lqip,
  stats, usps,
  contactEmail, contactPhone, officeAddress, operatingHours, socialLinks, ratingValue, ratingCount, bestRating
}`)
