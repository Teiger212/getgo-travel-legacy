/**
 * Upload Unsplash images to Sanity and attach them to blog posts.
 * Run: npx tsx scripts/upload-blog-images.ts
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

const posts = [
  {
    _id: "blogPost-first-time-halong",
    url: "https://images.unsplash.com/photo-1675111066042-9baa4c343157?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Ha Long Bay limestone karsts rising from emerald water at sunset",
  },
  {
    _id: "blogPost-best-street-food-hanoi",
    url: "https://images.unsplash.com/photo-1537113235536-4be2d071fa33?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Vietnamese street food stall in Hanoi",
  },
  {
    _id: "blogPost-sapa-trekking-guide",
    url: "https://images.unsplash.com/photo-1565834009162-792910c3b46a?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Terraced rice fields in Sapa, Vietnam",
  },
  {
    _id: "blogPost-vietnam-visa-2026",
    url: "https://images.unsplash.com/photo-1581553673739-c4906b5d0de8?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Passport and travel documents for Vietnam",
  },
  {
    _id: "blogPost-hoi-an-or-hue",
    url: "https://images.unsplash.com/photo-1701397955118-79059690ef50?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Colorful lanterns in Hoi An ancient town, Vietnam",
  },
  {
    _id: "blogPost-mekong-delta-day-trip",
    url: "https://images.unsplash.com/photo-1651938897018-eb5de39a3914?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Boats on the Mekong Delta waterway in southern Vietnam",
  },
  {
    _id: "blogPost-choosing-halong-cruise",
    url: "https://images.unsplash.com/photo-1675111066042-9baa4c343157?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Cruise boats in Ha Long Bay surrounded by limestone karsts",
  },
  {
    _id: "blogPost-ninh-binh-hidden-gem",
    url: "https://images.unsplash.com/photo-1557750255-c76072a7aad1?w=1200&h=680&fit=crop&auto=format&q=80",
    alt: "Ninh Binh karst landscape with river and lush greenery",
  },
]

async function upload() {
  for (const post of posts) {
    const slug = post._id.replace("blogPost-", "")
    console.log(`Uploading image for ${slug}...`)

    const response = await fetch(post.url)
    if (!response.ok) {
      console.error(`  Failed to fetch image: ${response.status}`)
      continue
    }

    const buffer = Buffer.from(await response.arrayBuffer())
    const asset = await client.assets.upload("image", buffer, {
      filename: `blog-${slug}.jpg`,
    })

    await client
      .patch(post._id)
      .set({
        featuredImage: {
          _type: "image",
          alt: post.alt,
          asset: { _type: "reference", _ref: asset._id },
        },
      })
      .commit()

    console.log(`  Done — asset ${asset._id}`)
  }

  console.log(`\nUploaded images for ${posts.length} blog posts`)
}

upload().catch((err) => {
  console.error("Upload failed:", err)
  process.exit(1)
})
