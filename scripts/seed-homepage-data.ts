/**
 * Seed Sanity with homepage data: siteSettings (USPs + stats) and testimonials.
 * Run: npx tsx scripts/seed-homepage-data.ts
 */
import { createClient } from "next-sanity"
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN!,
  useCdn: false,
})

// ── Site Settings (English) ──────────────────────────────────────────────────

const siteSettings = {
  _id: "siteSettings-en",
  _type: "siteSettings",
  language: "en",
  heroHeadline: "Discover Vietnam, Your Way",
  heroSubheadline:
    "From Ha Long Bay cruises to hidden trails — curated travel experiences with a local team you can trust.",
  stats: [
    { _key: "stat1", _type: "stat", value: "8+", label: "Years of Experience" },
    { _key: "stat2", _type: "stat", value: "15,000+", label: "Happy Travelers" },
    { _key: "stat3", _type: "stat", value: "35+", label: "Cruises Vetted" },
    { _key: "stat4", _type: "stat", value: "4.9", label: "Average Rating" },
  ],
  usps: [
    {
      _key: "usp1",
      _type: "usp",
      icon: "ShieldCheck",
      title: "Verified Cruises",
      description:
        "Every vessel personally inspected by our team. We check safety records, cabin conditions, and crew qualifications so you don't have to.",
    },
    {
      _key: "usp2",
      _type: "usp",
      icon: "BadgeDollarSign",
      title: "Best Price Guarantee",
      description:
        "Book with confidence. If you find a lower price for the same cruise, we'll match it and give you a complimentary upgrade.",
    },
    {
      _key: "usp3",
      _type: "usp",
      icon: "MapPin",
      title: "Local Expertise",
      description:
        "Our team lives in Ha Long. We've sailed every route, tested every cabin class, and know which cruises deliver on their promises.",
    },
    {
      _key: "usp4",
      _type: "usp",
      icon: "Headphones",
      title: "24/7 Support",
      description:
        "From your first question to your last day on the water, our travel specialists are a message away — in your timezone.",
    },
  ],
  contactEmail: "hello@getgo.vn",
  contactPhone: "+84 123 456 789",
  officeAddress: "123 Old Quarter, Hanoi, Vietnam",
  operatingHours: "Mon–Sun, 8:00 AM – 10:00 PM (ICT)",
}

// ── Testimonials ─────────────────────────────────────────────────────────────

const testimonials = [
  {
    _id: "testimonial-sarah-james",
    internalName: "Sarah & James",
    location: "Melbourne, Australia",
    rating: 5,
    featured: true,
    order: 1,
  },
  {
    _id: "testimonial-thomas-muller",
    internalName: "Thomas Muller",
    location: "Berlin, Germany",
    rating: 5,
    featured: true,
    order: 2,
  },
  {
    _id: "testimonial-mei-chen",
    internalName: "Mei Chen",
    location: "Taipei, Taiwan",
    rating: 5,
    featured: true,
    order: 3,
  },
]

const testimonialTranslations = [
  {
    _id: "testimonialTranslation-sarah-james-en",
    _type: "testimonialTranslation",
    testimonial: { _type: "reference", _ref: "testimonial-sarah-james" },
    language: "en",
    name: "Sarah & James",
    text: "We were nervous about booking a Ha Long Bay cruise online — so many sites felt sketchy. GetGo's honest reviews and transparent pricing made us feel safe. The Era Cruise exceeded every expectation.",
  },
  {
    _id: "testimonialTranslation-thomas-muller-en",
    _type: "testimonialTranslation",
    testimonial: { _type: "reference", _ref: "testimonial-thomas-muller" },
    language: "en",
    name: "Thomas Muller",
    text: "The team helped us find the perfect cruise for our family with two young kids. They knew exactly which boats had family cabins and kid-friendly activities. Couldn't have planned it without them.",
  },
  {
    _id: "testimonialTranslation-mei-chen-en",
    _type: "testimonialTranslation",
    testimonial: { _type: "reference", _ref: "testimonial-mei-chen" },
    language: "en",
    name: "Mei Chen",
    text: "What I appreciated most was the honesty. They told us which cruise was best for our budget instead of pushing the most expensive option. The bay itself was beyond anything I imagined.",
  },
]

// ── Execute ──────────────────────────────────────────────────────────────────

async function seed() {
  const tx = client.transaction()

  // Site settings
  tx.createOrReplace(siteSettings)

  // Testimonials (parent docs)
  for (const t of testimonials) {
    tx.createOrReplace({ ...t, _type: "testimonial" })
  }

  // Testimonial translations
  for (const tt of testimonialTranslations) {
    tx.createOrReplace(tt)
  }

  const result = await tx.commit()
  console.log(`Seeded ${result.documentIds.length} documents`)
}

seed().catch((err) => {
  console.error("Seed failed:", err)
  process.exit(1)
})
