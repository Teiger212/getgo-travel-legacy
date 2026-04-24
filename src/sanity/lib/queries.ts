import { defineQuery } from "next-sanity"

// Only paginated tour queries build the translation subquery dynamically
// (numeric pagination interpolation isn't supported by the groq tagged
// template), so those skip defineQuery() and use translationJoin() below.
function translationJoin(childType: string, parentRef: string, fields: string): string {
  return `...coalesce(
    *[_type == "${childType}" && ${parentRef}._ref == ^._id && language == $language][0] { ${fields} },
    *[_type == "${childType}" && ${parentRef}._ref == ^._id && language == "en"][0] { ${fields} },
    { "name": internalName }
  )`
}

// TypeGen constraint: only plain string-literal consts work inside
// defineQuery() template interpolation — no function calls, ternaries,
// or concatenation. Stick to `${CONST_NAME}` with top-level consts.

const PRODUCT_LIST_TRANSLATION_FIELDS = "name, description, groupSize, highlights"

const CRUISE_DETAIL_TRANSLATION_FIELDS = `
  name, description, groupSize, highlights, fullDescription,
  itinerary[]{ title, description, activities },
  bookingFeatures,
  amenities[]{ category, items },
  includes, excludes,
  cabinTypes[]{ ..., bedType, viewType, hasBalcony, maxOccupancy, "imageLqip": image.asset->metadata.lqip }, seo
`

const TOUR_DETAIL_TRANSLATION_FIELDS =
  "name, description, fullDescription, groupSize, priceNote, highlights, includes, excludes, itinerary, seo"

const BLOG_LIST_TRANSLATION_FIELDS = "title, excerpt, readTime"

const BLOG_DETAIL_TRANSLATION_FIELDS = "title, excerpt, body, readTime, seo"

const TEAM_MEMBER_TRANSLATION_FIELDS = "name, role, bio"

const TESTIMONIAL_TRANSLATION_FIELDS = "name, text"

const RELATED_PRODUCT_TRANSLATION_FIELDS = "name, description"

const GUIDE_LIST_TRANSLATION_FIELDS = "title, excerpt"

const GUIDE_DETAIL_TRANSLATION_FIELDS = "title, excerpt, body, tableOfContents, seo"

export const CRUISES_QUERY =
  defineQuery(`*[_type == "cruise"] | order(isFeatured desc, internalName asc) {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, launchYear, cabinCount, durationDays, durationNights, price, rating, reviewCount, isFeatured, badge, bestFor,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const FEATURED_CRUISES_QUERY =
  defineQuery(`*[_type == "cruise" && isFeatured == true] | order(internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, durationDays, durationNights, price, rating, reviewCount, badge, bestFor,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const CRUISE_BY_SLUG_QUERY = defineQuery(`*[_type == "cruise" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  gallery[]{ ..., "lqip": asset->metadata.lqip },
  cruiseArea, regions, launchYear, cabinCount, durationDays, durationNights, price, rating, reviewCount, isFeatured, badge, bestFor,
  relatedGuides[]->{ _id, "slug": slug.current,
    ...coalesce(
      *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { title },
      *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { title },
      { "title": internalName }
    )
  },
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${CRUISE_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${CRUISE_DETAIL_TRANSLATION_FIELDS} }
  )
}`)

export const CRUISE_SLUGS_QUERY = defineQuery(
  `*[_type == "cruise"] { "slug": slug.current, _updatedAt }`,
)

export const BLOG_POSTS_QUERY =
  defineQuery(`*[_type == "blogPost"] | order(featured desc, publishedAt desc) {
  _id, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured, regions,
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { ${BLOG_LIST_TRANSLATION_FIELDS} },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { ${BLOG_LIST_TRANSLATION_FIELDS} },
    { "title": internalName }
  )
}`)

export const BLOG_POST_BY_SLUG_QUERY =
  defineQuery(`*[_type == "blogPost" && slug.current == $slug][0] {
  _id, _updatedAt, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured, regions,
  relatedProducts[]->{ _type, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      { "name": internalName }
    )
  },
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    bio, credentials,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { ${BLOG_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { ${BLOG_DETAIL_TRANSLATION_FIELDS} },
    { "title": internalName }
  )
}`)

export const BLOG_SLUGS_QUERY = defineQuery(
  `*[_type == "blogPost"] { "slug": slug.current, _updatedAt }`,
)

export const GUIDES_QUERY =
  defineQuery(`*[_type == "guide"] | order(isFeatured desc, lastReviewed desc) {
  _id, "slug": slug.current, mainImage, "mainImageLqip": mainImage.asset->metadata.lqip,
  regions, isFeatured, lastReviewed,
  ...coalesce(
    *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
    *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
    { "title": internalName, "excerpt": null }
  )
}`)

export const GUIDE_BY_SLUG_QUERY = defineQuery(`*[_type == "guide" && slug.current == $slug][0] {
  _id, _updatedAt, "slug": slug.current, mainImage, "mainImageLqip": mainImage.asset->metadata.lqip,
  regions, isFeatured, lastReviewed,
  relatedProducts[]->{ _type, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${RELATED_PRODUCT_TRANSLATION_FIELDS} },
      { "name": internalName }
    )
  },
  relatedGuides[]->{ _id, "slug": slug.current, mainImage, "mainImageLqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
      *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { ${GUIDE_LIST_TRANSLATION_FIELDS} },
      { "title": internalName, "excerpt": null }
    )
  },
  ...coalesce(
    *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { ${GUIDE_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { ${GUIDE_DETAIL_TRANSLATION_FIELDS} },
    { "title": internalName, "body": null, "excerpt": null, "tableOfContents": null, "seo": null }
  )
}`)

export const GUIDE_SLUGS_QUERY = defineQuery(
  `*[_type == "guide"] { "slug": slug.current, _updatedAt }`,
)

const FAQ_TRANSLATION_FIELDS = "question, answer"

export const FAQ_ENTRIES_QUERY =
  defineQuery(`*[_type == "faqEntry"] | order(category asc, order asc, internalName asc) {
  _id,
  category,
  order,
  isFeatured,
  ...coalesce(
    *[_type == "faqEntryTranslation" && faqEntry._ref == ^._id && language == $language][0] { ${FAQ_TRANSLATION_FIELDS} },
    *[_type == "faqEntryTranslation" && faqEntry._ref == ^._id && language == "en"][0] { ${FAQ_TRANSLATION_FIELDS} },
    { "question": internalName, "answer": null }
  )
}`)

export const TEAM_MEMBERS_QUERY =
  defineQuery(`*[_type == "teamMember"] | order(order asc, internalName asc) {
  _id, photo, "photoLqip": photo.asset->metadata.lqip,
  ...coalesce(
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == $language][0] { ${TEAM_MEMBER_TRANSLATION_FIELDS} },
    *[_type == "teamMemberTranslation" && teamMember._ref == ^._id && language == "en"][0] { ${TEAM_MEMBER_TRANSLATION_FIELDS} },
    { "name": internalName, "role": null, "bio": null }
  )
}`)

export const FEATURED_TESTIMONIALS_QUERY =
  defineQuery(`*[_type == "testimonial" && featured == true] | order(order asc, internalName asc) {
  _id, rating,
  ...coalesce(
    *[_type == "testimonialTranslation" && testimonial._ref == ^._id && language == $language][0] { ${TESTIMONIAL_TRANSLATION_FIELDS} },
    *[_type == "testimonialTranslation" && testimonial._ref == ^._id && language == "en"][0] { ${TESTIMONIAL_TRANSLATION_FIELDS} },
    { "name": internalName, "text": "" }
  )
}`)

export const FEATURED_EXTERNAL_REVIEWS_QUERY =
  defineQuery(`*[_type == "externalReview" && featured == true] | order(order asc, reviewerName asc) {
  _id, platform, reviewerName, rating, text, reviewDate, platformUrl
}`)

const translationSubquery = (fields: string) => translationJoin("tourTranslation", "tour", fields)

const TOURS_LIST_FIELDS = `_id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType, badge, bestFor, ${translationSubquery(PRODUCT_LIST_TRANSLATION_FIELDS)}`

export const TOURS_QUERY =
  defineQuery(`*[_type == "tour"] | order(isFeatured desc, durationDays asc, internalName asc) {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType, badge, bestFor,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

// Raw template string — groq tagged templates don't support numeric interpolation.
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
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, durationNights, price, rating, reviewCount, regions, countries, badge, bestFor,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const TOUR_BY_SLUG_QUERY = defineQuery(`*[_type == "tour" && slug.current == $slug][0] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, gallery[]{ ..., "lqip": asset->metadata.lqip },
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType, badge, bestFor,
  relatedGuides[]->{ _id, "slug": slug.current,
    ...coalesce(
      *[_type == "guideTranslation" && guide._ref == ^._id && language == $language][0] { title },
      *[_type == "guideTranslation" && guide._ref == ^._id && language == "en"][0] { title },
      { "title": internalName }
    )
  },
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${TOUR_DETAIL_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${TOUR_DETAIL_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const TOUR_SLUGS_QUERY = defineQuery(
  `*[_type == "tour"] { "slug": slug.current, _updatedAt }`,
)

export const RELATED_CRUISES_QUERY =
  defineQuery(`*[_type == "cruise" && slug.current != $slug] | order(isFeatured desc, internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  cruiseArea, regions, durationDays, durationNights, price, rating, reviewCount, badge, bestFor,
  ...coalesce(
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

export const RELATED_TOURS_QUERY =
  defineQuery(`*[_type == "tour" && slug.current != $slug && ($region == "" || $region in regions)] | order(isFeatured desc, durationDays asc, internalName asc) [0...3] {
  _id, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
  durationDays, durationNights, price, rating, reviewCount, isFeatured, regions, countries, tourType, badge, bestFor,
  ...coalesce(
    *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ${PRODUCT_LIST_TRANSLATION_FIELDS} },
    { "name": internalName }
  )
}`)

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
