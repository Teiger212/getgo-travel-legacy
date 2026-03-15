import { groq } from "next-sanity"

// Cruises
export const CRUISES_QUERY = groq`*[_type == "cruise"] | order(featured desc, name asc) {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, price, rating, reviewCount, guests, description, badge, featured
}`

export const FEATURED_CRUISES_QUERY = groq`*[_type == "cruise" && featured == true] | order(name asc) [0...3] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, duration, price, rating, reviewCount, description, badge
}`

export const CRUISE_BY_SLUG_QUERY = groq`*[_type == "cruise" && slug.current == $slug][0] {
  _id, name, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip, gallery[]{ ..., "lqip": asset->metadata.lqip }, duration, price, rating, reviewCount, guests,
  description, fullDescription, badge, itinerary, cabinTypes[]{ ..., "imageLqip": image.asset->metadata.lqip }, bookingFeatures, seo
}`

export const CRUISE_SLUGS_QUERY = groq`*[_type == "cruise"] { "slug": slug.current }`

// Blog
export const BLOG_POSTS_QUERY = groq`*[_type == "blogPost"] | order(publishedAt desc) {
  _id, title, "slug": slug.current, excerpt, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip, publishedAt, readTime, category,
  "authorName": author->name
}`

export const BLOG_POST_BY_SLUG_QUERY = groq`*[_type == "blogPost" && slug.current == $slug][0] {
  _id, title, "slug": slug.current, excerpt, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip, publishedAt, readTime, category,
  body, seo,
  "author": author->{ name, role, bio, photo, "photoLqip": photo.asset->metadata.lqip }
}`

export const BLOG_SLUGS_QUERY = groq`*[_type == "blogPost"] { "slug": slug.current }`

// Team
export const TEAM_MEMBERS_QUERY = groq`*[_type == "teamMember"] | order(order asc) {
  _id, name, role, bio, photo, "photoLqip": photo.asset->metadata.lqip
}`

// Testimonials
export const FEATURED_TESTIMONIALS_QUERY = groq`*[_type == "testimonial" && featured == true] | order(order asc) {
  _id, name, location, text, rating
}`

// Destinations
export const DESTINATION_HIGHLIGHTS_QUERY = groq`*[_type == "destinationHighlight"] | order(order asc) {
  _id, title, description, icon
}`

export const SEASONAL_CARDS_QUERY = groq`*[_type == "seasonalCard"] | order(order asc) {
  _id, title, description
}`

// Site Settings (singleton)
export const SITE_SETTINGS_QUERY = groq`*[_type == "siteSettings"][0] {
  heroHeadline, heroSubheadline, heroImage, "heroLqip": heroImage.asset->metadata.lqip,
  ogImage, aboutImage, "aboutLqip": aboutImage.asset->metadata.lqip, cruisePlaceholderImage, "cruisePlaceholderLqip": cruisePlaceholderImage.asset->metadata.lqip,
  stats, usps,
  contactEmail, contactPhone, officeAddress, operatingHours, socialLinks
}`
