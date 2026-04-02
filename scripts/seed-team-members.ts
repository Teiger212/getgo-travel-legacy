/**
 * Seed Sanity with team member data (parent docs + English translations + photos).
 * Run: npx tsx scripts/seed-team-members.ts
 */
import { createClient } from "next-sanity"
import { readFileSync } from "fs"
import { resolve } from "path"
import dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_API_TOKEN!,
  useCdn: false,
})

const PHOTO_DIR = resolve(__dirname, "../tmp-team-photos")

const teamMembers = [
  {
    id: "team-hinh-dang",
    internalName: "Hinh Đặng",
    photo: "hinh_dang.jpg",
    order: 1,
    name: "Hinh Đặng",
    role: "Co-Founder & CEO",
    bio: "We are truly delighted and honored to share our passion for exploration and local culture with you. Our deep pride and heartfelt love for our homeland constantly inspire us to grow, improve, and strive for excellence every day.",
  },
  {
    id: "team-trang-dang",
    internalName: "Trang Dang",
    photo: "trang_dang.jpg",
    order: 2,
    name: "Trang Dang",
    role: "Co-Founder",
    bio: "I go by the name of MersQ. This name was inspired by the word 'merci' in French. Thank you for believing in our GetGo Travel company's services. Welcome to Vietnam!",
  },
  {
    id: "team-thu-huyen",
    internalName: "Thu Huyen",
    photo: "huyen_dang.jpg",
    order: 3,
    name: "Thu Huyen",
    role: "Travel Consultant",
    bio: "I love traveling and experiencing places all across my country and around the world.",
  },
  {
    id: "team-tam-nguyen",
    internalName: "Tam Nguyen",
    photo: "tam_nguyen.jpg",
    order: 4,
    name: "Tam Nguyen",
    role: "Travel Consultant",
    bio: "I am passionate about connecting with people and exploring new destinations to learn and grow. As a tour consultant at GetGo Travel, I have the opportunity to understand customers' needs and create meaningful, memorable travel experiences.",
  },
]

async function uploadImage(filename: string) {
  const filePath = resolve(PHOTO_DIR, filename)
  const buffer = readFileSync(filePath)
  return client.assets.upload("image", buffer, { filename })
}

async function seed() {
  console.log("Seeding team members...\n")

  for (const member of teamMembers) {
    // Upload photo
    console.log(`  Uploading photo: ${member.photo}`)
    const imageAsset = await uploadImage(member.photo)

    // Create parent doc
    console.log(`  Creating teamMember: ${member.internalName}`)
    await client.createOrReplace({
      _id: member.id,
      _type: "teamMember",
      internalName: member.internalName,
      order: member.order,
      photo: {
        _type: "image",
        asset: { _type: "reference", _ref: imageAsset._id },
        alt: member.name,
      },
    })

    // Create English translation
    console.log(`  Creating translation (en): ${member.name}`)
    await client.createOrReplace({
      _id: `${member.id}-en`,
      _type: "teamMemberTranslation",
      teamMember: { _type: "reference", _ref: member.id },
      language: "en",
      name: member.name,
      role: member.role,
      bio: member.bio,
    })

    console.log(`  ✓ ${member.internalName}\n`)
  }

  console.log("Done! 4 team members seeded.")
}

seed().catch((err) => {
  console.error("Seed failed:", err)
  process.exit(1)
})
