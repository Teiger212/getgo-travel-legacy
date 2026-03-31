/**
 * Seed Sanity with sample blog posts, translations, and an author.
 * Run: npx tsx scripts/seed-blog-posts.ts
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

// ── Helper: Portable Text block ─────────────────────────────────────────────

function block(text: string, style = "normal"): object {
  return {
    _type: "block",
    _key: Math.random().toString(36).slice(2, 10),
    style,
    markDefs: [],
    children: [{ _type: "span", _key: "s1", text, marks: [] }],
  }
}

function body(paragraphs: string[]): object[] {
  return paragraphs.map((p) => block(p))
}

// ── Author ──────────────────────────────────────────────────────────────────

const author = {
  _id: "blogAuthor-linh-nguyen",
  _type: "blogAuthor",
  name: "Linh Nguyen",
  slug: { _type: "slug", current: "linh-nguyen" },
  bio: "Born and raised in Hanoi, Linh has spent the last decade exploring every corner of Vietnam. She leads GetGo's content team and personally vets every experience we recommend.",
  credentials: ["10+ years in Vietnam tourism", "Certified local guide"],
}

const authorRef = { _type: "reference", _ref: "blogAuthor-linh-nguyen" }

// ── Blog Posts ──────────────────────────────────────────────────────────────

const posts = [
  {
    _id: "blogPost-first-time-halong",
    internalName: "First Time in Ha Long Bay: What to Expect",
    slug: { _type: "slug", current: "first-time-halong-bay" },
    category: "destination-guides",
    publishedAt: "2026-03-15T08:00:00Z",
    featured: true,
    regions: ["halong"],
    author: authorRef,
  },
  {
    _id: "blogPost-best-street-food-hanoi",
    internalName: "Best Street Food in Hanoi",
    slug: { _type: "slug", current: "best-street-food-hanoi" },
    category: "food-drink",
    publishedAt: "2026-03-10T08:00:00Z",
    featured: false,
    regions: ["hanoi"],
    author: authorRef,
  },
  {
    _id: "blogPost-sapa-trekking-guide",
    internalName: "Sapa Trekking: Routes, Seasons & What to Pack",
    slug: { _type: "slug", current: "sapa-trekking-guide" },
    category: "travel-tips",
    publishedAt: "2026-03-05T08:00:00Z",
    featured: true,
    regions: ["sapa"],
    author: authorRef,
  },
  {
    _id: "blogPost-vietnam-visa-2026",
    internalName: "Vietnam Visa Guide 2026",
    slug: { _type: "slug", current: "vietnam-visa-guide-2026" },
    category: "planning-logistics",
    publishedAt: "2026-02-28T08:00:00Z",
    featured: false,
    regions: [],
    author: authorRef,
  },
  {
    _id: "blogPost-hoi-an-or-hue",
    internalName: "Hoi An vs Hue: Which Should You Visit?",
    slug: { _type: "slug", current: "hoi-an-vs-hue" },
    category: "destination-guides",
    publishedAt: "2026-02-20T08:00:00Z",
    featured: false,
    regions: ["hoian", "hue"],
    author: authorRef,
  },
  {
    _id: "blogPost-mekong-delta-day-trip",
    internalName: "Mekong Delta Day Trip from Ho Chi Minh City",
    slug: { _type: "slug", current: "mekong-delta-day-trip" },
    category: "destination-guides",
    publishedAt: "2026-02-15T08:00:00Z",
    featured: false,
    regions: ["mekong", "hochiminh"],
    author: authorRef,
  },
  {
    _id: "blogPost-choosing-halong-cruise",
    internalName: "How to Choose the Right Ha Long Bay Cruise",
    slug: { _type: "slug", current: "choosing-halong-bay-cruise" },
    category: "cruise-reviews",
    publishedAt: "2026-02-10T08:00:00Z",
    featured: true,
    regions: ["halong"],
    author: authorRef,
  },
  {
    _id: "blogPost-ninh-binh-hidden-gem",
    internalName: "Ninh Binh: Vietnam's Underrated Hidden Gem",
    slug: { _type: "slug", current: "ninh-binh-hidden-gem" },
    category: "destination-guides",
    publishedAt: "2026-02-05T08:00:00Z",
    featured: false,
    regions: ["ninhbinh"],
    author: authorRef,
  },
]

// ── Translations (English only) ─────────────────────────────────────────────

const translations = [
  {
    _id: "blogPostTranslation-first-time-halong-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-first-time-halong" },
    language: "en",
    title: "First Time in Ha Long Bay: What to Expect",
    excerpt:
      "Everything you need to know before your first cruise — from what to pack to which routes offer the best views. An honest guide from someone who's sailed them all.",
    readTime: "8 min read",
    body: body([
      "Ha Long Bay is one of those places that actually lives up to the photos. Nearly 2,000 limestone karsts rising from emerald water, fishing villages tucked into quiet coves, and sunsets that stop you mid-sentence.",
      "But here's what the brochures don't tell you: not all cruises are created equal. Some boats are floating hotels with kayaking and cooking classes. Others are overcrowded ferries with a buffet lunch. The difference between a magical trip and a disappointing one usually comes down to which vessel you choose.",
      "We've sailed dozens of routes across Ha Long Bay, Lan Ha Bay, and Bai Tu Long Bay. In this guide, we'll walk you through what to expect on your first visit — the honest version, not the sales pitch.",
      "The best time to visit is October through December. The skies are clear, the humidity drops, and the water is calm enough for kayaking. January and February can be foggy — beautiful in its own way, but not ideal for photography. Avoid July and August if you can; it's peak typhoon season and some cruises cancel on short notice.",
      "Pack layers. Mornings on the water are cooler than you'd expect, even in summer. Sunscreen is essential, and bring a waterproof bag for kayaking excursions. Most cruises provide towels and basic toiletries, but bring your own sunscreen — the onboard shop charges triple.",
      "A two-day, one-night cruise is enough for most travelers. You'll see the main karsts, visit a cave, kayak through a lagoon, and catch the sunset from the sundeck. Three-day cruises add Lan Ha Bay or a floating village visit — worth it if you have the time, but not essential for a first trip.",
      "One more thing: book directly or through a trusted agency, not through a random tout on the street in Hanoi. Scams are rare these days, but quality varies wildly. That's exactly why we started GetGo — to help travelers skip the guesswork.",
    ]),
  },
  {
    _id: "blogPostTranslation-best-street-food-hanoi-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-best-street-food-hanoi" },
    language: "en",
    title: "Best Street Food in Hanoi: A Local's Guide",
    excerpt:
      "Forget the tourist restaurants. Here's where Hanoi locals actually eat — from the best pho in the Old Quarter to bun cha spots that haven't changed in 30 years.",
    readTime: "6 min read",
    body: body([
      "Hanoi's street food isn't just good — it's the reason many travelers extend their trip. The city runs on tiny plastic stools, charcoal grills, and recipes passed down through generations.",
      "Start your morning with pho. Not at a restaurant with English menus and air conditioning — at a stall where the broth has been simmering since 4 AM. Pho Thin on Lo Duc Street is the real deal: beef pho with a rich, slightly smoky broth and fresh herbs piled on the side.",
      "For lunch, bun cha is non-negotiable. Grilled pork patties served with cold rice noodles, fresh herbs, and a sweet-sour dipping broth. Bun Cha Huong Lien in the Old Quarter became famous after a certain former US president ate there, but the food was legendary long before that.",
      "Banh mi gets all the international press, but in Hanoi the real sandwich is banh mi trung — a crispy baguette with fried egg, pate, pickled vegetables, and chili sauce. Grab one from any cart in the Old Quarter for about 20,000 VND (less than a dollar).",
      "Egg coffee — ca phe trung — sounds strange but tastes like liquid tiramisu. Whipped egg yolk with condensed milk on top of strong Vietnamese coffee. Cafe Giang near Hoan Kiem Lake invented it in the 1940s and still makes the best version.",
      "One tip: eat where locals eat. If a stall has a queue of Vietnamese people at noon, that's your sign. If it's empty at lunchtime with laminated English menus, keep walking.",
    ]),
  },
  {
    _id: "blogPostTranslation-sapa-trekking-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-sapa-trekking-guide" },
    language: "en",
    title: "Sapa Trekking: Routes, Seasons & What to Pack",
    excerpt:
      "A practical guide to trekking in Sapa — which trails to choose, when to go, what to bring, and how to hire a guide from the local Hmong community.",
    readTime: "7 min read",
    body: body([
      "Sapa sits at 1,500 meters in Vietnam's northwest highlands, and the trekking here is unlike anything else in Southeast Asia. Terraced rice paddies cascade down mountain slopes, Hmong and Dao villages dot the valleys, and on clear days you can see Fansipan — Indochina's highest peak — from the trail.",
      "The classic trek is the Sapa to Cat Cat Village loop. It's a half-day walk through rice terraces with a waterfall at the bottom. Easy enough for most fitness levels, and the views are stunning. For something more challenging, the Muong Hoa Valley trek takes you through Ta Van and Lao Chai villages over two days with a homestay.",
      "September and October are the best months for trekking. The rice terraces are golden and ready for harvest, the weather is cool and mostly dry, and the trails are in good condition. March through May is the planting season — the terraces are flooded and green, which is beautiful but muddier underfoot.",
      "Avoid December through February unless you enjoy trekking in fog. Temperatures can drop below freezing at night, and the mountain roads get icy. June through August is rainy season — trails become slippery and leeches come out in force.",
      "Hire a local guide. Not just because the trails are confusing (they are), but because the Hmong and Dao women who lead most treks know these mountains intimately. They'll take you to viewpoints tourists miss, introduce you to families in the villages, and explain the rice cultivation cycle that shapes life here.",
      "Pack waterproof hiking boots (trails are muddy even in dry season), a rain jacket, sunscreen, and a refillable water bottle. Bring cash — there are no ATMs in the villages. And leave the heavy backpack at your hotel; a day pack with water and snacks is all you need.",
    ]),
  },
  {
    _id: "blogPostTranslation-vietnam-visa-2026-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-vietnam-visa-2026" },
    language: "en",
    title: "Vietnam Visa Guide 2026: E-Visa, Exemptions & Tips",
    excerpt:
      "The latest on Vietnam's visa policies — who needs one, how to apply for an e-visa, and common mistakes to avoid at immigration.",
    readTime: "5 min read",
    body: body([
      "Vietnam's visa policy has gotten significantly more traveler-friendly in recent years. As of 2026, citizens of 25 countries can enter visa-free for up to 45 days, and the e-visa system covers almost everyone else.",
      "The e-visa is the way to go for most travelers. It costs $25, takes 3 business days to process, and is valid for 90 days with single entry. Apply through the official government portal — not third-party sites that charge extra fees for the same service.",
      "Visa-exempt countries include the UK (45 days), Germany, France, Italy, Spain (45 days), Japan, South Korea (45 days), and several ASEAN nations. Check the latest list before your trip — exemptions have been expanded several times recently.",
      "Common mistakes at immigration: your passport must be valid for at least 6 months beyond your entry date. Have a printed copy of your e-visa approval (some airports accept digital, but don't risk it). And make sure the entry port on your e-visa matches where you're actually arriving.",
      "If you're planning to stay longer than 90 days or need multiple entries, you'll need a traditional visa through a Vietnamese embassy or consulate. Processing takes about a week and costs vary by country.",
    ]),
  },
  {
    _id: "blogPostTranslation-hoi-an-or-hue-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-hoi-an-or-hue" },
    language: "en",
    title: "Hoi An vs Hue: Which Should You Visit?",
    excerpt:
      "Two of Central Vietnam's most beloved destinations, just three hours apart. Here's how to decide — or why you should visit both.",
    readTime: "6 min read",
    body: body([
      "Hoi An and Hue are both on every Vietnam itinerary, and for good reason. But they're very different places, and if you're short on time, you might need to choose. Here's the honest comparison.",
      "Hoi An is the charming one. A small riverside town with lantern-lit streets, tailor shops on every corner, and some of the best food in Vietnam. The Old Town is a UNESCO World Heritage Site, and it earns it — the architecture is a mix of Chinese, Japanese, and French colonial styles that somehow works perfectly together.",
      "Hue is the historic one. The former imperial capital of Vietnam, with a sprawling citadel, royal tombs, and pagodas along the Perfume River. It's quieter than Hoi An, more contemplative. If you're interested in Vietnamese history and culture, Hue delivers in a way few other cities can.",
      "For food, it's a tie — but different styles. Hoi An is famous for cao lau (thick noodles with pork and greens), white rose dumplings, and banh mi. Hue is known for bun bo Hue (spicy beef noodle soup), banh beo (steamed rice cakes), and a royal cuisine tradition that dates back centuries.",
      "Our recommendation: visit both. They're only three hours apart by car (the Hai Van Pass drive is spectacular), and two nights in each gives you enough time. But if you must choose: Hoi An for first-time visitors who want atmosphere and relaxation, Hue for history buffs and repeat visitors looking for something deeper.",
    ]),
  },
  {
    _id: "blogPostTranslation-mekong-delta-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-mekong-delta-day-trip" },
    language: "en",
    title: "Mekong Delta Day Trip from Ho Chi Minh City",
    excerpt:
      "A practical guide to visiting the Mekong Delta from Saigon — floating markets, coconut villages, and what most tour operators won't tell you.",
    readTime: "6 min read",
    body: body([
      "The Mekong Delta is Vietnam's rice bowl — a vast network of rivers, canals, and islands south of Ho Chi Minh City where life moves at the pace of the water. A day trip from Saigon gives you a taste, but even a short visit is worth it.",
      "Most day trips head to Ben Tre or My Tho, about two hours from the city. You'll board a small boat, cruise through narrow canals shaded by coconut palms, visit a coconut candy workshop, sample tropical fruit at a local orchard, and maybe catch a traditional music performance.",
      "The floating markets are the highlight — if you go early enough. Cai Rang (near Can Tho) is the biggest, but it's a 3.5-hour drive from Saigon, so it works better as an overnight trip. For a day trip, Cai Be is more accessible and still gives you the floating market experience.",
      "What most tours don't tell you: the Mekong Delta is best visited in the dry season (November through April). During rainy season, some canals flood and boat trips get shortened. Also, the floating markets start at dawn — if your tour departs Saigon at 8 AM, you'll arrive when the market is already winding down.",
      "Skip the large group tours with 40 people on a bus. The smaller the group, the better the experience. You'll get into narrower canals, visit less-touristy villages, and actually hear the guide. We run small-group trips with a maximum of 8 travelers.",
    ]),
  },
  {
    _id: "blogPostTranslation-choosing-halong-cruise-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-choosing-halong-cruise" },
    language: "en",
    title: "How to Choose the Right Ha Long Bay Cruise",
    excerpt:
      "With over 500 boats on the bay, picking the right cruise is overwhelming. Here's our framework for matching your budget, style, and group to the right vessel.",
    readTime: "9 min read",
    body: body([
      "Ha Long Bay has over 500 licensed cruise boats, and they range from floating dormitories to five-star boutique vessels. The difference in experience is enormous, and the price gap isn't always as big as you'd think. Choosing well is the single most important decision for your trip.",
      "Start with your budget. Budget cruises (under $100/person/night) get you on the water, but expect shared bathrooms, basic meals, and crowded routes. Mid-range ($150 to $250) is the sweet spot — private cabins, decent food, kayaking included, and routes that avoid the most crowded areas. Luxury ($300+) adds butler service, spa treatments, and exclusive itineraries.",
      "Duration matters more than you think. A day cruise (6 to 8 hours) is cheap but rushed — you're basically on a boat tour with lunch. Two days/one night is the minimum for a real cruise experience. Three days/two nights lets you reach Bai Tu Long Bay or Lan Ha Bay, which are less crowded and arguably more beautiful.",
      "Consider your group. Couples should look at boutique boats with 10 to 20 cabins — intimate atmosphere, better service, sunset cocktails on a quiet deck. Families need boats with connecting cabins and kid-friendly activities (check if kayaking has age minimums). Solo travelers often enjoy the social atmosphere of mid-range boats with 30+ cabins.",
      "Route matters. Most cruises sail through the main Ha Long Bay area — beautiful but busy, especially around Sung Sot Cave. Lan Ha Bay (south) is quieter with more kayaking opportunities. Bai Tu Long Bay (northeast) is the least crowded and feels the most remote. We can help you match your preferences to the right route.",
      "Red flags to watch for: prices that seem too good to be true (they are), boats without TQVN safety certification, operators who won't show you cabin photos, and anyone who pressures you to book immediately. Take your time, compare options, and ask questions.",
      "We've personally inspected every cruise we recommend. That means we've slept in the cabins, eaten the meals, and talked to the crew. If a boat doesn't meet our standards, it doesn't make our list — regardless of commission rates.",
    ]),
  },
  {
    _id: "blogPostTranslation-ninh-binh-en",
    _type: "blogPostTranslation",
    blogPost: { _type: "reference", _ref: "blogPost-ninh-binh-hidden-gem" },
    language: "en",
    title: "Ninh Binh: Vietnam's Underrated Hidden Gem",
    excerpt:
      "Ha Long Bay on land — that's how locals describe Ninh Binh. Limestone karsts, rice paddies, ancient temples, and a fraction of the crowds.",
    readTime: "5 min read",
    body: body([
      "Ninh Binh is only two hours south of Hanoi, but it feels like a different world. Imagine Ha Long Bay's limestone karsts, but rising from rice paddies instead of water. Add ancient temples, quiet rivers perfect for rowboat rides, and almost no crowds — that's Ninh Binh.",
      "Tam Coc is the star attraction: a boat ride through three caves along the Ngo Dong River, surrounded by rice paddies and karst mountains. It's stunning, especially in May through June when the rice is golden. Trang An is similar but longer, with more caves and the added bonus of being a UNESCO World Heritage Site.",
      "Don't skip Bai Dinh Pagoda, the largest Buddhist temple complex in Southeast Asia. The scale is extraordinary — 500 stone arhat statues line the path to the main temple, and the views from the hilltop are worth the climb.",
      "Mua Cave is the Instagram spot: 500 steps to the top of a karst peak with a panoramic view of the Tam Coc valley below. Go at sunrise to beat the heat and the crowds. It's a steep climb but manageable for most fitness levels.",
      "Most travelers visit Ninh Binh as a day trip from Hanoi, but we recommend staying overnight. The countryside is beautiful at dusk, the homestays are charming, and you'll have Tam Coc almost to yourself in the early morning.",
    ]),
  },
]

// ── Execute ─────────────────────────────────────────────────────────────────

async function seed() {
  const tx = client.transaction()

  // Author
  tx.createOrReplace(author)

  // Blog posts
  for (const post of posts) {
    tx.createOrReplace({ ...post, _type: "blogPost" })
  }

  // Translations
  for (const t of translations) {
    tx.createOrReplace(t)
  }

  const result = await tx.commit()
  console.log(
    `Seeded ${result.documentIds.length} documents (1 author, ${posts.length} posts, ${translations.length} translations)`,
  )
}

seed().catch((err) => {
  console.error("Seed failed:", err)
  process.exit(1)
})
