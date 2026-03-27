import type { PortableTextBlock } from "@portabletext/types"

export interface SanityImage {
  _type: "image"
  asset: { _ref: string; _type: "reference" }
  hotspot?: { x: number; y: number; height: number; width: number }
  crop?: { top: number; bottom: number; left: number; right: number }
}

export interface SanityCruise {
  _id: string
  name: string
  slug: string
  mainImage?: SanityImage
  gallery?: SanityImage[]
  duration: string
  location?: string
  launchYear?: number
  cabinCount?: number
  price: number
  rating?: number
  reviewCount?: number
  guests?: string
  description: string
  fullDescription?: PortableTextBlock[]
  badge?: string
  featured: boolean
  itinerary?: {
    dayTitle: string
    dayDescription?: string
    activities: { time: string; activity: string }[]
  }[]
  cabinTypes?: {
    name: string
    slug: string
    subtitle?: string
    image?: SanityImage
    description: string
    size?: string
    price: number
    amenities: string[]
  }[]
  bookingFeatures?: string[]
  inclusions?: string[]
  exclusions?: string[]
  bestFor?: string[]
  seo?: { metaTitle?: string; metaDescription?: string }
}

export interface SanityBlogPost {
  _id: string
  _updatedAt?: string
  title: string
  slug: string
  excerpt?: string
  featuredImage?: SanityImage
  featuredImageLqip?: string
  publishedAt?: string
  readTime?: string
  category?: string
  body?: PortableTextBlock[]
  author?: {
    name: string
    role: string
    bio: string
    photo?: SanityImage
    photoLqip?: string
  }
  authorName?: string
  seo?: { metaTitle?: string; metaDescription?: string }
}

export interface SanityTeamMember {
  _id: string
  name: string
  role: string
  bio: string
  photo?: SanityImage
  photoLqip?: string
}

export interface SanityTestimonial {
  _id: string
  name: string
  location: string
  text: string
  rating: number
}

export interface SanityTour {
  _id: string
  name: string
  slug: string
  mainImage?: SanityImage
  lqip?: string
  gallery?: (SanityImage & { lqip?: string })[]
  duration: string
  durationDays: number
  price: number
  priceNote?: string
  rating: number
  reviewCount: number
  description: string
  badge?: string
  featured: boolean
  destinations: string[]
  countries?: string[]
  tourType?: string
  region?: string
  groupSize?: string
  highlights?: string[]
  includes?: string[]
  excludes?: string[]
  bestFor?: string[]
  itinerary?: {
    dayNumber: number
    title: string
    description?: string
    meals?: string
    accommodation?: string
  }[]
  seo?: { metaTitle?: string; metaDescription?: string }
}

/* ─── BaseProduct discriminated union ─────────────────────────── */

interface BaseProductFields {
  _id: string
  slug: string
  name: string
  description?: string
  image?: SanityImage
  lqip?: string
  rating?: number
  reviewCount?: number
  region?: string
  featured?: boolean
}

interface CruiseProduct extends BaseProductFields {
  type: "cruise"
  duration: string
  startingPrice: number
  guests?: string
}

interface TourProduct extends BaseProductFields {
  type: "tour"
  duration: string
  durationDays: number
  startingPrice: number
  destinations?: string[]
}

export type BaseProduct = CruiseProduct | TourProduct

export interface SanitySiteSettings {
  heroHeadline?: string
  heroSubheadline?: string
  heroImage?: SanityImage
  heroLqip?: string
  ogImage?: SanityImage
  aboutImage?: SanityImage
  aboutLqip?: string
  cruisePlaceholderImage?: SanityImage
  cruisePlaceholderLqip?: string
  stats?: { value: string; label: string }[]
  usps?: { icon: string; title: string; description: string }[]
  contactEmail?: string
  contactPhone?: string
  officeAddress?: string
  operatingHours?: string
  socialLinks?: { platform: string; url: string }[]
}
