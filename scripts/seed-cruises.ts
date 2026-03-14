/**
 * Seed script: Import cruise data from extracted JSON into Sanity.
 *
 * Prerequisites:
 *   - npm install @sanity/client (or use the bundled one from `sanity`)
 *   - Set SANITY_API_TOKEN env var to a write-capable token
 *
 * Usage:
 *   SANITY_API_TOKEN=<token> npx tsx scripts/seed-cruises.ts
 */

import { createClient } from "@sanity/client";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";

// ---------------------------------------------------------------------------
// Sanity client
// ---------------------------------------------------------------------------

const SANITY_PROJECT_ID = "d5dxb0ck";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "2024-01-01";

const token = process.env.SANITY_API_TOKEN;
if (!token) {
  console.error("Error: SANITY_API_TOKEN environment variable is required.");
  process.exit(1);
}

const client = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  apiVersion: SANITY_API_VERSION,
  token,
  useCdn: false,
});

// ---------------------------------------------------------------------------
// Types for the extracted JSON
// ---------------------------------------------------------------------------

interface ImageEntry {
  value: string;
  value_citation: string;
}

interface RawTour {
  tour_name: string;
  tour_name_citation: string;
  image_urls: ImageEntry[];
  pricing: string;
  pricing_citation: string;
  itinerary: string;
  itinerary_citation: string;
}

interface ExtractedData {
  tours: RawTour[];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateKey(): string {
  return randomUUID().replace(/-/g, "").slice(0, 12);
}

/**
 * Strip common suffixes like "Halong 1 Day", "Halong 1 Day Tour" from the
 * tour name to get just the cruise brand name.
 */
function cleanName(raw: string): string {
  return raw
    .replace(/\s+Halong\s+1\s+Day\s+Tour$/i, "")
    .replace(/\s+Halong\s+1\s+Day$/i, "")
    .trim();
}

/** Convert a name to kebab-case slug. */
function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Extract the lowest numeric dollar price from the pricing text.
 * E.g. "From $35.00/person. Halong Harbor | No transfer | $35." -> 35
 */
function parseLowestPrice(pricing: string): number {
  const matches = pricing.match(/\$(\d+(?:\.\d+)?)/g);
  if (!matches || matches.length === 0) return 0;
  const prices = matches.map((m) => parseFloat(m.replace("$", "")));
  return Math.min(...prices);
}

/**
 * Extract the direct image URL from a Next.js /_next/image proxy URL.
 * If the URL is already direct, return as-is.
 */
function extractDirectImageUrl(proxyUrl: string): string {
  try {
    const url = new URL(proxyUrl);
    const innerUrl = url.searchParams.get("url");
    if (innerUrl) {
      return decodeURIComponent(innerUrl);
    }
  } catch {
    // Not a valid URL with query params — return as-is.
  }
  return proxyUrl;
}

/**
 * Parse the itinerary text into structured activities.
 * The text uses patterns like "7:45-8:45: Description" or "12:30 – Description".
 */
function parseItinerary(
  text: string
): Array<{ _key: string; time: string; activity: string }> {
  // Split on time-stamp patterns at the start of segments.
  // Matches patterns like "7:45-8:45:", "12:30:", "14:00 –", "8:00-8:30 –"
  const segments = text.split(
    /(?=\d{1,2}:\d{2}(?:\s*[-–]\s*\d{1,2}:\d{2})?\s*[:\-–])/
  );

  const activities: Array<{ _key: string; time: string; activity: string }> =
    [];

  for (const segment of segments) {
    const trimmed = segment.trim();
    if (!trimmed) continue;

    // Extract time and description
    const match = trimmed.match(
      /^(\d{1,2}:\d{2}(?:\s*[-–]\s*\d{1,2}:\d{2})?)\s*[:\-–]+\s*(.+)$/
    );
    if (match) {
      const time = match[1].replace(/\s*[–]\s*/g, "-").trim();
      const description = match[2]
        .replace(/\s+/g, " ")
        .replace(/\.\s*$/, "")
        .trim();
      activities.push({
        _key: generateKey(),
        time,
        activity: description,
      });
    }
  }

  return activities;
}

/** Generate a brief description for a cruise based on its name. */
function generateDescription(name: string): string {
  const descriptions: Record<string, string> = {
    "Selina Cruise":
      "Explore Ha Long Bay aboard the Selina Cruise, featuring an all-inclusive day trip with kayaking, cave exploration, and a sunset party on the sundeck.",
    "Otis Cruise":
      "Discover the stunning limestone karsts of Ha Long Bay on the Otis Cruise, with fresh seafood lunch, cave exploration, and island activities included.",
    "Reina Cruise":
      "Sail through Ha Long Bay on the Reina Cruise, enjoying kayaking at Luon Cave, exploring Sung Sot Cave, and relaxing with a sunset tea party.",
    "Sunlight Grand Cruise":
      "Experience Ha Long Bay in style aboard the Sunlight Grand Cruise, with a buffet lunch, cave visits, island trekking, and a sunset party included.",
    "Sunlight Crystal Cruise":
      "Cruise Ha Long Bay on the Sunlight Crystal, featuring panoramic views from a modern vessel, cave exploration, kayaking, and an onboard sunset celebration.",
    "Alina Cruise":
      "Journey through Ha Long Bay on the Alina Cruise, with an all-inclusive itinerary featuring pearl farm visits, cave kayaking, and island beach time.",
  };
  return (
    descriptions[name] ||
    `Discover the beauty of Ha Long Bay aboard the ${name}, with an all-inclusive day cruise featuring lunch, kayaking, and cave exploration.`
  );
}

/** Random integer between min and max inclusive. */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ---------------------------------------------------------------------------
// Featured cruises list
// ---------------------------------------------------------------------------

const FEATURED_NAMES = new Set([
  "Selina Cruise",
  "Sunlight Grand Cruise",
  "Alina Cruise",
]);

// ---------------------------------------------------------------------------
// Default booking features
// ---------------------------------------------------------------------------

const BOOKING_FEATURES = [
  "All-inclusive lunch",
  "Kayaking or sampan",
  "Cave exploration",
  "Sunset party",
  "Hotel pickup available",
];

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const homedir = require("os").homedir();
  const dataPath = path.resolve(
    homedir,
    "Documents/Getgo/extract-data-2026-03-13.json"
  );

  // Allow overriding data path via CLI arg
  const resolvedPath = process.argv[2] || dataPath;

  if (!fs.existsSync(resolvedPath)) {
    console.error(`Data file not found: ${resolvedPath}`);
    console.error(
      "Usage: npx tsx scripts/seed-cruises.ts [path-to-extract-data.json]"
    );
    process.exit(1);
  }

  const raw = fs.readFileSync(resolvedPath, "utf-8");
  const data: ExtractedData = JSON.parse(raw);

  console.log(`Found ${data.tours.length} tours to import.\n`);

  // Build the image reference map for cruise-images.json
  const imageMap: Record<string, string[]> = {};

  const documents = data.tours.map((tour) => {
    const name = cleanName(tour.tour_name);
    const slug = toSlug(name);
    const price = parseLowestPrice(tour.pricing);
    const activities = parseItinerary(tour.itinerary);
    const isFeatured = FEATURED_NAMES.has(name);

    // Extract direct image URLs
    const directUrls = tour.image_urls.map((img) =>
      extractDirectImageUrl(img.value)
    );
    imageMap[slug] = directUrls;

    const doc = {
      _type: "cruise" as const,
      _id: `cruise-${slug}`,
      name,
      slug: { _type: "slug" as const, current: slug },
      duration: "1 Day",
      price,
      rating: 4.8,
      reviewCount: randomInt(80, 250),
      guests: "Up to 45 guests",
      description: generateDescription(name),
      featured: isFeatured,
      ...(isFeatured ? { badge: "Best Seller" } : {}),
      itinerary: [
        {
          _key: generateKey(),
          _type: "day",
          dayTitle: "Day 1 - Ha Long Bay Cruise",
          activities,
        },
      ],
      bookingFeatures: BOOKING_FEATURES,
    };

    return doc;
  });

  // Write cruise-images.json
  const imagesPath = path.resolve(__dirname, "cruise-images.json");
  fs.writeFileSync(imagesPath, JSON.stringify(imageMap, null, 2));
  console.log(`Wrote image reference map to ${imagesPath}\n`);

  // Create documents in Sanity
  let created = 0;
  let errors = 0;

  for (const doc of documents) {
    try {
      console.log(`Creating: ${doc.name} (${doc.slug.current})...`);
      await client.createOrReplace(doc);
      created++;
      console.log(`  OK - price: $${doc.price}, featured: ${doc.featured}`);
    } catch (err) {
      errors++;
      console.error(`  FAILED: ${err}`);
    }
  }

  console.log(
    `\nDone. Created ${created} cruise(s), ${errors} error(s).`
  );
  console.log(
    "\nNote: Images must be uploaded manually via Sanity Studio."
  );
  console.log(
    "Refer to scripts/cruise-images.json for the direct image URLs."
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
