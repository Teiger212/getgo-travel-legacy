import { groq } from "next-sanity"

// Language filter: match requested language, fall back to "en" or docs without language set (backward compat)
const langFilter = `(language == $language || (!defined(language) && $language == "en"))`

// Cruises
export const CRUISES_QUERY = groq`*[_type == "cruise" && ${langFilter}] | order(featured desc, name asc) {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, location, launchYear, cabinCount, price, rating, reviewCount, guests, description, badge, featured
}`

export const FEATURED_CRUISES_QUERY = groq`*[_type == "cruise" && featured == true && ${langFilter}] | order(name asc) [0...3] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, price, rating, reviewCount, description, badge
}`

export const CRUISE_BY_SLUG_QUERY = groq`*[_type == "cruise" && slug.current == $slug && ${langFilter}][0] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, gallery[]{ ..., "lqip": asset->metadata.lqip }, duration, location, launchYear, cabinCount, price, rating, reviewCount, guests,
  description, fullDescription, badge, itinerary, cabinTypes[]{ ..., "imageLqip": image.asset->metadata.lqip }, bookingFeatures, seo
}`

export const CRUISE_SLUGS_QUERY = groq`*[_type == "cruise"] { "slug": slug.current }`

// Blog
export const BLOG_POSTS_QUERY = groq`*[_type == "blogPost" && ${langFilter}] | order(publishedAt desc) {
  _id, title, "slug": slug.current, excerpt, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip, publishedAt, readTime, category,
  "authorName": author->name
}`

export const BLOG_POST_BY_SLUG_QUERY = groq`*[_type == "blogPost" && slug.current == $slug && ${langFilter}][0] {
  _id, title, "slug": slug.current, excerpt, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip, publishedAt, readTime, category,
  body, seo,
  "author": author->{ name, role, bio, photo, "photoLqip": photo.asset->metadata.lqip }
}`

export const BLOG_SLUGS_QUERY = groq`*[_type == "blogPost"] { "slug": slug.current }`

// Team
export const TEAM_MEMBERS_QUERY = groq`*[_type == "teamMember" && ${langFilter}] | order(order asc) {
  _id, name, role, bio, photo, "photoLqip": photo.asset->metadata.lqip
}`

// Testimonials
export const FEATURED_TESTIMONIALS_QUERY = groq`*[_type == "testimonial" && featured == true && ${langFilter}] | order(order asc) {
  _id, name, location, text, rating
}`

// Tours
export const TOURS_QUERY = groq`*[_type == "tour" && ${langFilter}] | order(featured desc, durationDays asc, name asc) {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, durationDays, price, rating, reviewCount, description, badge, featured, destinations, countries, tourType, region, groupSize
}`

export const TOURS_PAGINATED_QUERY = groq`*[_type == "tour" && ${langFilter}] | order(featured desc, durationDays asc, name asc) [$start..$end] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, durationDays, price, rating, reviewCount, description, badge, featured, destinations, countries, tourType, region, groupSize
}`

export const TOURS_COUNT_QUERY = groq`count(*[_type == "tour" && ${langFilter}])`

export const TOURS_PAGINATED_BY_REGION_QUERY = groq`*[_type == "tour" && region == $region && ${langFilter}] | order(featured desc, price asc, name asc) [$start..$end] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, durationDays, price, rating, reviewCount, description, badge, featured, destinations, countries, tourType, region, groupSize
}`

export const TOURS_COUNT_BY_REGION_QUERY = groq`count(*[_type == "tour" && region == $region && ${langFilter}])`

export const FEATURED_TOURS_QUERY = groq`*[_type == "tour" && featured == true && ${langFilter}] | order(name asc) [0...3] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, durationDays, price, rating, reviewCount, description, badge, destinations, countries, region
}`

export const TOUR_BY_SLUG_QUERY = groq`*[_type == "tour" && slug.current == $slug && ${langFilter}][0] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, gallery[]{ ..., "lqip": asset->metadata.lqip },
  duration, durationDays, price, priceNote, rating, reviewCount, badge, featured, destinations, countries, tourType, groupSize,
  description, highlights, includes, excludes, itinerary, region, seo
}`

export const TOUR_SLUGS_QUERY = groq`*[_type == "tour"] { "slug": slug.current }`

// Site Settings — language-specific document IDs: "siteSettings-en", "siteSettings-vi", etc.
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
