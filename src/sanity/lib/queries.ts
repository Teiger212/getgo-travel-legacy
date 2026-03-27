import { groq } from "next-sanity"

// Language filter for types still using per-locale documents (blogPost)
// TODO: Remove once blogPost is migrated to parent+child pattern
const langFilter = `(language == $language || (!defined(language) && $language == "en"))`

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
// Use translationSubquery() for tours. Cruises use inline fragments because
// they need different field sets for list vs detail views.
// ---------------------------------------------------------------------------

/** Reusable translation subquery for parent+child content types. */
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

const cruiseListTranslation = translationJoin(
  "cruiseTranslation",
  "cruise",
  "name, description, duration, badge, guests, bestFor",
)

const cruiseFullTranslation = `...coalesce(
  *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] {
    name, description, duration, badge, guests, fullDescription, itinerary, bookingFeatures,
    inclusions, exclusions, bestFor,
    cabinTypes[]{ ..., "imageLqip": image.asset->metadata.lqip }, seo
  },
  *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] {
    name, description, duration, badge, guests, fullDescription, itinerary, bookingFeatures,
    inclusions, exclusions, bestFor,
    cabinTypes[]{ ..., "imageLqip": image.asset->metadata.lqip }, seo
  }
)`

export const CRUISES_QUERY = groq`*[_type == "cruise"] | order(featured desc, internalName asc) {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  location, launchYear, cabinCount, price, rating, reviewCount, featured,
  ${cruiseListTranslation}
}`

export const FEATURED_CRUISES_QUERY = groq`*[_type == "cruise" && featured == true] | order(internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  location, price, rating, reviewCount,
  ${cruiseListTranslation}
}`

export const CRUISE_BY_SLUG_QUERY = groq`*[_type == "cruise" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  gallery[]{ ..., "lqip": asset->metadata.lqip },
  location, launchYear, cabinCount, price, rating, reviewCount, featured,
  ${cruiseFullTranslation}
}`

export const CRUISE_SLUGS_QUERY = groq`*[_type == "cruise"] { "slug": slug.current }`

// ---------------------------------------------------------------------------
// Blog — still per-locale (deferred for parent+child migration)
// Author dereferencing joins through teamMemberTranslation for name/role/bio
// ---------------------------------------------------------------------------

export const BLOG_POSTS_QUERY = groq`*[_type == "blogPost" && ${langFilter}] | order(publishedAt desc) {
  _id, title, "slug": slug.current, excerpt, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip, publishedAt, readTime, category,
  "authorName": coalesce(
    *[_type == "teamMemberTranslation" && teamMember._ref == ^.author._ref && language == $language][0].name,
    *[_type == "teamMemberTranslation" && teamMember._ref == ^.author._ref && language == "en"][0].name
  )
}`

export const BLOG_POST_BY_SLUG_QUERY = groq`*[_type == "blogPost" && slug.current == $slug && ${langFilter}][0] {
  _id, _updatedAt, title, "slug": slug.current, excerpt, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip, publishedAt, readTime, category,
  body, seo,
  "author": author->{ photo, "photoLqip": photo.asset->metadata.lqip,
    ...coalesce(
      *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == $language][0] { name, role, bio },
      *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == "en"][0] { name, role, bio }
    )
  }
}`

export const BLOG_SLUGS_QUERY = groq`*[_type == "blogPost"] { "slug": slug.current, language }`

// ---------------------------------------------------------------------------
// Team Members — parent (teamMember) + child (teamMemberTranslation)
// ---------------------------------------------------------------------------

export const TEAM_MEMBERS_QUERY = groq`*[_type == "teamMember"] | order(order asc, internalName asc) {
  _id, photo, "photoLqip": photo.asset->metadata.lqip,
  ...coalesce(
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == $language][0] { name, role, bio },
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == "en"][0] { name, role, bio }
  )
}`

// ---------------------------------------------------------------------------
// Testimonials — parent (testimonial) + child (testimonialTranslation)
// ---------------------------------------------------------------------------

export const FEATURED_TESTIMONIALS_QUERY = groq`*[_type == "testimonial" && featured == true] | order(order asc, internalName asc) {
  _id, location, rating,
  ...coalesce(
    *[_type == "testimonialTranslation" && testimonial._ref == ^._id && language == $language][0] { name, text },
    *[_type == "testimonialTranslation" && testimonial._ref == ^._id && language == "en"][0] { name, text }
  )
}`

// ---------------------------------------------------------------------------
// Tours — parent (tour) + child (tourTranslation)
// ---------------------------------------------------------------------------

const tourTranslationFields = `name, description, duration, badge, priceNote, highlights, includes, excludes, itinerary, bestFor, seo`

const translationSubquery = (fields: string) => translationJoin("tourTranslation", "tour", fields)

const TOURS_LIST_FIELDS = `_id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, price, rating, reviewCount, featured, destinations, countries, tourType, region, groupSize, ${translationSubquery("name, description, duration, badge, highlights, bestFor")}`

export const TOURS_QUERY = groq`*[_type == "tour"] | order(featured desc, durationDays asc, internalName asc) {
  ${TOURS_LIST_FIELDS}
}`

const TOURS_PAGINATED_FIELDS = `_id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, price, rating, reviewCount, featured, destinations, countries, tourType, region, groupSize, ${translationSubquery("name, description, duration, badge, highlights, bestFor")}`

// Note: These use raw template strings (not groq``) because groq tagged
// templates don't support numeric interpolation for pagination slicing.
export function toursPaginatedQuery(start: number, end: number) {
  return `*[_type == "tour"] | order(featured desc, durationDays asc, internalName asc) [${start}..${end}] { ${TOURS_PAGINATED_FIELDS} }`
}

export const TOURS_COUNT_QUERY = groq`count(*[_type == "tour"])`

export function toursPaginatedByRegionQuery(start: number, end: number) {
  return `*[_type == "tour" && region == $region] | order(featured desc, price asc, internalName asc) [${start}..${end}] { ${TOURS_PAGINATED_FIELDS} }`
}

export const TOURS_COUNT_BY_REGION_QUERY = groq`count(*[_type == "tour" && region == $region])`

export const FEATURED_TOURS_QUERY = groq`*[_type == "tour" && featured == true] | order(internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, price, rating, reviewCount, destinations, countries, region,
  ${translationSubquery("name, description, duration, badge")}
}`

export const TOUR_BY_SLUG_QUERY = groq`*[_type == "tour" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, gallery[]{ ..., "lqip": asset->metadata.lqip },
  durationDays, price, rating, reviewCount, featured, destinations, countries, tourType, groupSize, region,
  ${translationSubquery(tourTranslationFields)}
}`

export const TOUR_SLUGS_QUERY = groq`*[_type == "tour"] { "slug": slug.current }`

// ---------------------------------------------------------------------------
// Related Products — for detail page "You Might Also Like" sections
// ---------------------------------------------------------------------------

export const RELATED_CRUISES_QUERY = groq`*[_type == "cruise" && slug.current != $slug] | order(featured desc, internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  location, price, rating, reviewCount,
  ${cruiseListTranslation}
}`

export const RELATED_TOURS_QUERY = groq`*[_type == "tour" && slug.current != $slug && ($region == "" || region == $region)] | order(featured desc, durationDays asc, internalName asc) [0...3] {
  ${TOURS_LIST_FIELDS}
}`

// ---------------------------------------------------------------------------
// Site Settings
// ---------------------------------------------------------------------------

export const SITE_SETTINGS_QUERY = groq`coalesce(
  *[_type == "siteSettings" && _id == "siteSettings-" + $language][0],
  *[_type == "siteSettings" && _id == "siteSettings-en"][0],
  *[_type == "siteSettings" && _id == "siteSettings"][0]
) {
  heroHeadline, heroSubheadline, heroImage, "heroLqip": heroImage.asset->metadata.lqip,
  ogImage, aboutImage, "aboutLqip": aboutImage.asset->metadata.lqip, cruisePlaceholderImage, "cruisePlaceholderLqip": cruisePlaceholderImage.asset->metadata.lqip,
  stats, usps,
  contactEmail, contactPhone, officeAddress, operatingHours, socialLinks
}`
