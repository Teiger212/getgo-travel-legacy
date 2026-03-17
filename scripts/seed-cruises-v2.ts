/**
 * Seed script: Import 66 new overnight cruises into Sanity for all 5 locales.
 *
 * 1. Keeps existing 6 day cruises untouched
 * 2. Deletes any non-day-cruise docs
 * 3. Seeds 66 EN docs with main image uploads
 * 4. Seeds vi/zh/ko/ja docs sharing the same image assets
 *
 * Usage:
 *   SANITY_API_TOKEN=<token> npx tsx scripts/seed-cruises-v2.ts
 *
 * Options:
 *   --skip-images    Skip image uploads (use existing refs or leave empty)
 *   --locale <code>  Seed only one locale (e.g., --locale en)
 *   --dry-run        Print what would be created without writing to Sanity
 */

import { createClient, type SanityAssetDocument } from "@sanity/client";
import { randomUUID } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { cruises } from "../src/data/cruises";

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
// CLI flags
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const skipImages = args.includes("--skip-images");
const dryRun = args.includes("--dry-run");
const localeFlag = args.includes("--locale")
  ? args[args.indexOf("--locale") + 1]
  : null;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LOCALES = ["en", "vi", "zh", "ko", "ja"] as const;
type Locale = (typeof LOCALES)[number];

const EXISTING_DAY_CRUISE_PREFIXES = [
  "cruise-selina",
  "cruise-otis",
  "cruise-reina",
  "cruise-sunlight-grand",
  "cruise-sunlight-crystal",
  "cruise-alina",
];

function isExistingDayCruise(id: string): boolean {
  return EXISTING_DAY_CRUISE_PREFIXES.some((prefix) => id.startsWith(prefix));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateKey(): string {
  return randomUUID().replace(/-/g, "").slice(0, 12);
}

async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function uploadToSanity(
  buffer: Buffer,
  filename: string
): Promise<SanityAssetDocument> {
  const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
  const contentType = ext === "png" ? "image/png" : "image/jpeg";
  return client.assets.upload("image", buffer, { filename, contentType });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Translation cache
// ---------------------------------------------------------------------------

const TRANSLATIONS_PATH = path.resolve(__dirname, "cruise-translations.json");

interface TranslationEntry {
  name: string;
  description: string;
}

type TranslationCache = Record<string, Record<string, TranslationEntry>>;

function loadTranslations(): TranslationCache {
  if (fs.existsSync(TRANSLATIONS_PATH)) {
    return JSON.parse(fs.readFileSync(TRANSLATIONS_PATH, "utf-8"));
  }
  return {};
}

function saveTranslations(cache: TranslationCache): void {
  fs.writeFileSync(TRANSLATIONS_PATH, JSON.stringify(cache, null, 2));
}

// ---------------------------------------------------------------------------
// Build Sanity document
// ---------------------------------------------------------------------------

function buildCruiseDoc(
  cruise: (typeof cruises)[number],
  locale: Locale,
  mainImageRef?: string,
  translatedName?: string,
  translatedDescription?: string
) {
  return {
    _type: "cruise" as const,
    _id: `cruise-${cruise.slug}-${locale}`,
    language: locale,
    name: translatedName ?? cruise.name,
    slug: { _type: "slug" as const, current: cruise.slug },
    duration: cruise.duration,
    location: cruise.location,
    launchYear: cruise.launchYear || undefined,
    cabinCount: cruise.cabinCount || undefined,
    price: cruise.price,
    description: translatedDescription ?? cruise.description,
    featured: false,
    ...(cruise.highlights.length > 0
      ? { bookingFeatures: cruise.highlights }
      : {}),
    ...(mainImageRef
      ? {
          mainImage: {
            _type: "image" as const,
            asset: { _type: "reference" as const, _ref: mainImageRef },
          },
        }
      : {}),
    ...(cruise.itinerary.length > 0
      ? {
          itinerary: cruise.itinerary.map((day) => ({
            _key: generateKey(),
            _type: "day",
            dayTitle: `Day ${day.dayNumber}: ${day.title}`,
            dayDescription: day.description,
            activities: [] as { _key: string; time: string; activity: string }[],
          })),
        }
      : {}),
    ...(cruise.cabinTypes.length > 0
      ? {
          cabinTypes: cruise.cabinTypes.map((cabin) => ({
            _key: generateKey(),
            _type: "cabin",
            name: cabin.name,
            slug: {
              _type: "slug" as const,
              current: cabin.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, ""),
            },
            description: cabin.features.join(", "),
            size: cabin.size || undefined,
            amenities: cabin.features,
          })),
        }
      : {}),
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log(`Seed Cruises V2`);
  console.log(`  Cruises to seed: ${cruises.length}`);
  console.log(`  Locales: ${localeFlag || LOCALES.join(", ")}`);
  console.log(`  Skip images: ${skipImages}`);
  console.log(`  Dry run: ${dryRun}\n`);

  // Step 1: Delete non-day-cruise docs
  if (!localeFlag || localeFlag === "en") {
    console.log("Step 1: Cleaning up old overnight cruise docs...");
    const existingIds: string[] = await client.fetch(
      `*[_type == "cruise"]._id`
    );
    const toDelete = existingIds.filter((id) => !isExistingDayCruise(id));
    if (toDelete.length > 0 && !dryRun) {
      // Delete in batches of 100
      for (let i = 0; i < toDelete.length; i += 100) {
        const batch = toDelete.slice(i, i + 100);
        let tx = client.transaction();
        for (const id of batch) tx = tx.delete(id);
        await tx.commit();
        console.log(
          `  Deleted batch ${Math.floor(i / 100) + 1}: ${batch.length} docs`
        );
      }
      console.log(`  Total deleted: ${toDelete.length} docs`);
    } else {
      console.log(
        `  Would delete ${toDelete.length} docs (kept ${existingIds.length - toDelete.length} day cruises)`
      );
    }
  }

  // Step 2: Seed EN docs with images
  const localesToSeed = localeFlag
    ? ([localeFlag] as Locale[])
    : ([...LOCALES] as Locale[]);

  const imageRefs: Record<string, string> = {};

  if (localesToSeed.includes("en")) {
    console.log(`\nStep 2: Seeding ${cruises.length} EN cruises...`);

    for (let i = 0; i < cruises.length; i++) {
      const cruise = cruises[i];
      console.log(
        `\n[${i + 1}/${cruises.length}] ${cruise.name} (${cruise.slug})`
      );

      // Upload main image
      let mainImageRef: string | undefined;
      if (!skipImages && cruise.imageUrl) {
        try {
          console.log(`  Downloading: ${cruise.imageUrl}`);
          const buffer = await downloadImage(cruise.imageUrl);
          if (!dryRun) {
            const asset = await uploadToSanity(buffer, `${cruise.slug}.jpg`);
            mainImageRef = asset._id;
            imageRefs[cruise.slug] = mainImageRef;
            console.log(`  Uploaded: ${asset._id}`);
          } else {
            console.log(`  [DRY RUN] Would upload image`);
          }
          await sleep(300);
        } catch (err) {
          console.warn(`  Warning: Image upload failed: ${err}`);
        }
      }

      const doc = buildCruiseDoc(cruise, "en", mainImageRef);
      if (!dryRun) {
        await client.createOrReplace(doc);
        console.log(`  Created: ${doc._id} — $${cruise.price}`);
      } else {
        console.log(`  [DRY RUN] Would create: ${doc._id}`);
      }
    }
  }

  // Step 3: Seed non-EN locales
  const nonENLocales = localesToSeed.filter((l) => l !== "en");
  if (nonENLocales.length > 0) {
    // Load translation cache
    const translationCache = loadTranslations();

    console.log(
      `\nStep 3: Seeding ${nonENLocales.length} non-EN locales × ${cruises.length} cruises...`
    );

    for (const locale of nonENLocales) {
      console.log(`\n── Locale: ${locale} ──`);

      for (let i = 0; i < cruises.length; i++) {
        const cruise = cruises[i];
        const mainImageRef = imageRefs[cruise.slug];

        // Check translation cache
        const cached = translationCache[cruise.slug]?.[locale];
        const translatedName = cached?.name;
        const translatedDescription = cached?.description;

        const doc = buildCruiseDoc(
          cruise,
          locale,
          mainImageRef,
          translatedName,
          translatedDescription
        );

        if (!dryRun) {
          await client.createOrReplace(doc);
        }

        if ((i + 1) % 10 === 0) {
          console.log(`  [${i + 1}/${cruises.length}] created`);
        }
      }
      console.log(`  Done: ${cruises.length} docs for ${locale}`);
    }
  }

  console.log(`\n${"=".repeat(50)}`);
  console.log(`Seed complete!`);
  console.log(
    `Expected: ${cruises.length} × ${localesToSeed.length} = ${cruises.length * localesToSeed.length} new docs`
  );
  console.log(`Plus 6 existing day cruises (untouched)`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
