/**
 * Extract structured cruise data from scraped markdown files.
 *
 * Reads .firecrawl/cruises/*.md → writes src/data/cruises.ts + scripts/cruise-image-urls.json
 *
 * Usage: npx tsx scripts/extract-cruises.ts
 */

import * as fs from "fs";
import * as path from "path";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CruiseCabin {
  name: string;
  imageUrl: string;
  features: string[]; // e.g. ["Room with balcony", "Sea view", "Double/twin", "32 m²"]
  size: string; // e.g. "32 m²"
  bedType: string; // e.g. "Double/twin", "King bed", "Family"
}

interface ItineraryDay {
  dayNumber: number;
  title: string;
  meals: string; // e.g. "L, D" or "B, L"
  description: string;
}

interface Cruise {
  name: string;
  slug: string;
  location: string;
  launchYear: number;
  cabinCount: number;
  price: number;
  originalPrice: number;
  duration: string; // "2 Days / 1 Night" or "3 Days / 2 Nights"
  description: string;
  imageUrl: string; // main image
  imageUrls: string[]; // all gallery images
  cabinTypes: CruiseCabin[];
  itinerary: ItineraryDay[];
  highlights: string[];
  sourceUrl: string;
}

// ---------------------------------------------------------------------------
// Existing cruises to skip
// ---------------------------------------------------------------------------

const EXISTING_SLUGS = new Set([
  "selina-cruise",
  "otis-cruise",
  "reina-cruise",
  "sunlight-grand-cruise",
  "sunlight-crystal-cruise",
  "alina-cruise",
]);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/['']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeLocation(raw: string): string {
  const lower = raw.toLowerCase().trim();
  if (lower.includes("lan ha")) return "Lan Ha Bay";
  if (lower.includes("bai tu long")) return "Bai Tu Long Bay";
  return "Ha Long Bay"; // default — includes "Halong Bay"
}

function extractPrice(line: string): number {
  const match = line.match(/\$(\d+)/);
  return match ? parseInt(match[1], 10) : 0;
}

function extractYear(line: string): number {
  const match = line.match(/(\d{4})/);
  return match ? parseInt(match[1], 10) : 0;
}

function extractCabinCount(line: string): number {
  const match = line.match(/(\d+)\s*Cabin/i);
  return match ? parseInt(match[1], 10) : 0;
}

function extractImages(content: string): string[] {
  const urls: string[] = [];
  const regex = /!\[.*?\]\((https:\/\/www\.vietnamescapetours\.com\/uploads\/[^\s)]+)\)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    if (!urls.includes(match[1])) {
      urls.push(match[1]);
    }
  }
  return urls;
}

function extractCabinImages(content: string): string[] {
  const urls: string[] = [];
  const regex = /\[!\[.*?\]\((https:\/\/www\.vietnamescapetours\.com\/uploads\/rooms\/[^\s)]+)\)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    if (!urls.includes(match[1])) {
      urls.push(match[1]);
    }
  }
  return urls;
}

function extractDuration(content: string): string {
  // Look for "Cruise Tour:CruiseName 2 Day/1 Night" or "3 Day/2 Night"
  const match3d = content.match(/3\s*Day\s*\/\s*2\s*Night/i);
  const match2d = content.match(/2\s*Day\s*\/\s*1\s*Night/i);
  if (match3d && match2d) return "2 Days / 1 Night"; // has both, default to shorter
  if (match3d) return "3 Days / 2 Nights";
  if (match2d) return "2 Days / 1 Night";
  return "2 Days / 1 Night"; // default
}

function extractDurations(content: string): string[] {
  const durations: string[] = [];
  if (content.match(/2\s*Day\s*\/\s*1\s*Night/i)) durations.push("2 Days / 1 Night");
  if (content.match(/3\s*Day\s*\/\s*2\s*Night/i)) durations.push("3 Days / 2 Nights");
  return durations.length > 0 ? durations : ["2 Days / 1 Night"];
}

function extractOverview(content: string): string {
  const overviewMatch = content.match(/### Overview\s*\n+([\s\S]*?)(?=\n###|\n## |\n- \[Full Itinerary|\n\*\*Highlight)/);
  if (!overviewMatch) return "";

  // Clean up markdown links and formatting
  let text = overviewMatch[1]
    .replace(/\*\*\[([^\]]+)\]\([^)]+\)\*\*/g, "$1") // **[text](url)** → text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // [text](url) → text
    .replace(/\*\*([^*]+)\*\*/g, "$1") // **text** → text
    .replace(/\n+/g, " ")
    .trim();

  // Limit to ~500 chars
  if (text.length > 500) {
    text = text.slice(0, 497) + "...";
  }
  return text;
}

function extractHighlights(content: string): string[] {
  const highlights: string[] = [];

  // Look for "Highlight" section with bullet points
  const highlightMatch = content.match(/\*\*Highlight[s]?.*?\*\*\s*\n([\s\S]*?)(?=\n###|\n## |\n\*\*[A-Z])/i);
  if (highlightMatch) {
    const lines = highlightMatch[1].split("\n");
    for (const line of lines) {
      const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim();
      if (cleaned && cleaned.length > 3 && cleaned.length < 200) {
        highlights.push(cleaned);
      }
    }
  }

  // Also try "Things to do" section
  const thingsMatch = content.match(/#### Things to do.*?\n([\s\S]*?)(?=\n####|\n###)/i);
  if (thingsMatch && highlights.length === 0) {
    const items = thingsMatch[1].split("\n").filter(l => l.trim().startsWith("-"));
    for (const item of items.slice(0, 8)) {
      const cleaned = item.replace(/^-\s*/, "").trim();
      if (cleaned) highlights.push(cleaned);
    }
  }

  return highlights.slice(0, 10);
}

function extractCabins(content: string): CruiseCabin[] {
  const cabins: CruiseCabin[] = [];
  const cabinImages = extractCabinImages(content);

  // Match cabin blocks: ### [CabinName](javascript:;) followed by bullet features
  const cabinRegex = /### \[([^\]]+)\]\(javascript:;\)\s*\n((?:\s*-\s+[^\n]+\n)*)/g;
  let match;
  let imageIdx = 0;

  while ((match = cabinRegex.exec(content)) !== null) {
    const name = match[1].trim();
    const featureBlock = match[2];

    // Skip duplicates
    if (cabins.some(c => c.name === name)) continue;

    const features: string[] = [];
    let size = "";
    let bedType = "";

    for (const line of featureBlock.split("\n")) {
      const feature = line.replace(/^-\s+/, "").replace(/\[More info\].*/, "").trim();
      if (!feature || feature === "More info") continue;

      features.push(feature);

      if (feature.match(/\d+\s*m²/)) size = feature;
      if (feature.match(/Double|Twin|King|Family|Single/i)) bedType = feature;
    }

    if (features.length > 0) {
      cabins.push({
        name,
        imageUrl: cabinImages[imageIdx] || "",
        features,
        size,
        bedType,
      });
      imageIdx++;
    }
  }

  return cabins;
}

function extractItinerary(content: string): ItineraryDay[] {
  const days: ItineraryDay[] = [];

  // Match: #### **Day N:** Title (Meals)
  const dayRegex = /####\s*\*\*Day\s+(\d+):\*\*\s*([^(]+?)(?:\(([^)]*)\))?\s*\n([\s\S]*?)(?=####\s*\*\*Day|\n## |\n###[^#]|\n\*\*Note|\n---|\n\n\n)/g;
  let match;

  while ((match = dayRegex.exec(content)) !== null) {
    const dayNumber = parseInt(match[1], 10);
    const title = match[2].trim().replace(/\*\*/g, "");
    const meals = match[3]?.trim() || "";
    let description = match[4]
      .replace(/\*\*\[([^\]]+)\]\([^)]+\)\*\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\n+/g, " ")
      .trim();

    if (description.length > 800) {
      description = description.slice(0, 797) + "...";
    }

    // Only add if not a duplicate day number (some pages have 2D/1N and 3D/2N itineraries)
    if (!days.some(d => d.dayNumber === dayNumber)) {
      days.push({ dayNumber, title, meals, description });
    }
  }

  return days;
}

// ---------------------------------------------------------------------------
// Parse a single file
// ---------------------------------------------------------------------------

function parseFile(filePath: string): Cruise | null {
  const content = fs.readFileSync(filePath, "utf-8");
  const lines = content.split("\n");

  // Extract slug from filename
  const filename = path.basename(filePath, ".md");
  // vietnamescapetours.com-cruise-capella-cruise.html → capella-cruise
  const slugMatch = filename.match(/com-cruise-(.+?)\.html$/);
  if (!slugMatch) {
    console.warn(`  Skipping ${filename}: can't extract slug`);
    return null;
  }
  const slug = slugMatch[1];

  if (EXISTING_SLUGS.has(slug)) {
    console.log(`  Skipping ${slug}: already exists`);
    return null;
  }

  // Line 1: # Name
  const name = (lines[0] || "").replace(/^#\s+/, "").trim();
  if (!name) {
    console.warn(`  Skipping ${filename}: no name found`);
    return null;
  }

  // Skip pages that got redirected (name contains markdown links)
  if (name.includes("[") || name.includes("(")) {
    console.warn(`  Skipping ${filename}: page redirected or malformed`);
    return null;
  }

  // Lines 2-11: metadata
  let location = "";
  let launchYear = 0;
  let cabinCount = 0;
  let originalPrice = 0;
  let price = 0;

  for (let i = 1; i < Math.min(15, lines.length); i++) {
    const line = lines[i].trim();
    if (!line) continue;

    if (line.match(/Bay|bay/i) && !line.startsWith("-") && !line.startsWith("[") && !line.startsWith("#")) {
      location = normalizeLocation(line);
    }
    if (line.match(/Launched in/i)) {
      launchYear = extractYear(line);
    }
    if (line.match(/\d+\s*Cabin/i)) {
      cabinCount = extractCabinCount(line);
    }
    if (line.match(/^from\s+_\$/i)) {
      originalPrice = extractPrice(line);
    }
    if (line.match(/^US\s+\*\*\$/)) {
      price = extractPrice(line);
    }
  }

  // Default location if not found
  if (!location) location = "Ha Long Bay";

  const imageUrls = extractImages(content);
  const duration = extractDuration(content);
  const description = extractOverview(content);
  const cabinTypes = extractCabins(content);
  const itinerary = extractItinerary(content);
  const highlights = extractHighlights(content);

  // Manual price overrides for pages that don't display pricing
  const PRICE_OVERRIDES: Record<string, { price: number; originalPrice: number }> = {
    "le-theatre-cruise": { price: 175, originalPrice: 220 },
    "paradise-grand-cruise": { price: 180, originalPrice: 230 },
  };
  if (PRICE_OVERRIDES[slug]) {
    price = PRICE_OVERRIDES[slug].price;
    originalPrice = PRICE_OVERRIDES[slug].originalPrice;
  }

  // Manual cabin count overrides
  const CABIN_OVERRIDES: Record<string, number> = {
    "grand-pioneers": 20, // luxury yacht, ~20 suites
  };
  if (CABIN_OVERRIDES[slug]) {
    cabinCount = CABIN_OVERRIDES[slug];
  }

  // Source URL
  const sourceUrl = `https://www.vietnamescapetours.com/cruise/${slug}.html`;

  return {
    name,
    slug,
    location,
    launchYear,
    cabinCount,
    price,
    originalPrice,
    duration,
    description: description || `Discover the beauty of Ha Long Bay aboard the ${name}.`,
    imageUrl: imageUrls[0] || "",
    imageUrls,
    cabinTypes,
    itinerary,
    highlights,
    sourceUrl,
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main() {
  const cruisesDir = path.resolve(__dirname, "../.firecrawl/cruises");
  const files = fs.readdirSync(cruisesDir).filter(f => f.endsWith(".md"));

  console.log(`Found ${files.length} scraped cruise files.\n`);

  const cruises: Cruise[] = [];
  let skipped = 0;
  let failed = 0;

  for (const file of files.sort()) {
    console.log(`Processing: ${file}`);
    try {
      const cruise = parseFile(path.join(cruisesDir, file));
      if (cruise) {
        cruises.push(cruise);
        console.log(`  ✓ ${cruise.name} — $${cruise.price}, ${cruise.cabinCount} cabins, ${cruise.cabinTypes.length} cabin types, ${cruise.itinerary.length} days`);
      } else {
        skipped++;
      }
    } catch (err) {
      failed++;
      console.error(`  ✗ Failed: ${err}`);
    }
  }

  console.log(`\n${"=".repeat(50)}`);
  console.log(`Extracted: ${cruises.length}, Skipped: ${skipped}, Failed: ${failed}`);

  // Write TypeScript data file
  const tsContent = `/**
 * Extracted cruise data from vietnamescapetours.com.
 * Generated by scripts/extract-cruises.ts — do not edit manually.
 */

export interface CruiseCabin {
  name: string;
  imageUrl: string;
  features: string[];
  size: string;
  bedType: string;
}

export interface CruiseItineraryDay {
  dayNumber: number;
  title: string;
  meals: string;
  description: string;
}

export interface Cruise {
  name: string;
  slug: string;
  location: string;
  launchYear: number;
  cabinCount: number;
  price: number;
  originalPrice: number;
  duration: string;
  description: string;
  imageUrl: string;
  imageUrls: string[];
  cabinTypes: CruiseCabin[];
  itinerary: CruiseItineraryDay[];
  highlights: string[];
  sourceUrl: string;
}

export const cruises: Cruise[] = ${JSON.stringify(cruises, null, 2)};
`;

  const tsPath = path.resolve(__dirname, "../src/data/cruises.ts");
  fs.writeFileSync(tsPath, tsContent);
  console.log(`\nWrote ${cruises.length} cruises to ${tsPath}`);

  // Write image URL map
  const imageMap: Record<string, string[]> = {};
  for (const cruise of cruises) {
    imageMap[cruise.slug] = cruise.imageUrls;
  }
  const jsonPath = path.resolve(__dirname, "cruise-image-urls.json");
  fs.writeFileSync(jsonPath, JSON.stringify(imageMap, null, 2));
  console.log(`Wrote image URL map to ${jsonPath}`);

  // Summary stats
  const totalImages = cruises.reduce((sum, c) => sum + c.imageUrls.length, 0);
  const totalCabins = cruises.reduce((sum, c) => sum + c.cabinTypes.length, 0);
  const withItinerary = cruises.filter(c => c.itinerary.length > 0).length;
  const locations = new Map<string, number>();
  for (const c of cruises) {
    locations.set(c.location, (locations.get(c.location) || 0) + 1);
  }

  console.log(`\nStats:`);
  console.log(`  Total images: ${totalImages}`);
  console.log(`  Total cabin types: ${totalCabins}`);
  console.log(`  With itinerary: ${withItinerary}/${cruises.length}`);
  console.log(`  Locations:`);
  for (const [loc, count] of locations) {
    console.log(`    ${loc}: ${count}`);
  }
}

main();
