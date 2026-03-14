/**
 * Upload cruise images to Sanity from existing URLs.
 *
 * Reads cruise-images.json, downloads each image, uploads to Sanity CDN,
 * then patches each cruise document with mainImage + gallery.
 *
 * Usage:
 *   SANITY_API_TOKEN=<token> npx tsx scripts/upload-cruise-images.ts
 *
 * Future step: Replace these placeholder photos with professional photography.
 */

import { createClient, type SanityAssetDocument } from "@sanity/client";
import * as fs from "fs";
import * as path from "path";

// ---------------------------------------------------------------------------
// Config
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
// Helpers
// ---------------------------------------------------------------------------

/** Download an image from URL and return a Buffer. */
async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: ${res.status} ${res.statusText}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/** Upload a buffer to Sanity and return the asset document. */
async function uploadToSanity(
  buffer: Buffer,
  filename: string
): Promise<SanityAssetDocument> {
  return client.assets.upload("image", buffer, {
    filename,
    contentType: filename.toLowerCase().endsWith(".png")
      ? "image/png"
      : "image/jpeg",
  });
}

/** Small delay to avoid rate limiting. */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const imagesPath = path.resolve(__dirname, "cruise-images.json");
  if (!fs.existsSync(imagesPath)) {
    console.error(
      "cruise-images.json not found. Run seed-cruises.ts first."
    );
    process.exit(1);
  }

  const imageMap: Record<string, string[]> = JSON.parse(
    fs.readFileSync(imagesPath, "utf-8")
  );

  const slugs = Object.keys(imageMap);
  console.log(`Found ${slugs.length} cruises with images to upload.\n`);

  // Limit gallery images per cruise to keep it manageable
  const MAX_GALLERY_IMAGES = 12;

  for (const slug of slugs) {
    const urls = imageMap[slug];
    const cruiseId = `cruise-${slug}`;
    console.log(
      `\n--- ${slug} (${urls.length} images, uploading up to ${MAX_GALLERY_IMAGES + 1}) ---`
    );

    // First image = mainImage, rest = gallery
    const mainUrl = urls[0];
    const galleryUrls = urls.slice(1, MAX_GALLERY_IMAGES + 1);

    try {
      // Upload main image
      console.log(`  Uploading main image...`);
      const mainFilename = `${slug}-main.jpg`;
      const mainBuffer = await downloadImage(mainUrl);
      const mainAsset = await uploadToSanity(mainBuffer, mainFilename);
      console.log(`  Main image uploaded: ${mainAsset._id}`);

      // Upload gallery images
      const galleryRefs: Array<{
        _key: string;
        _type: "image";
        asset: { _type: "reference"; _ref: string };
      }> = [];

      for (let i = 0; i < galleryUrls.length; i++) {
        const url = galleryUrls[i];
        const filename = `${slug}-gallery-${i + 1}.jpg`;
        console.log(`  Uploading gallery ${i + 1}/${galleryUrls.length}...`);

        try {
          const buffer = await downloadImage(url);
          const asset = await uploadToSanity(buffer, filename);
          galleryRefs.push({
            _key: `gallery${i}`,
            _type: "image",
            asset: { _type: "reference", _ref: asset._id },
          });
          // Small delay between uploads
          await sleep(300);
        } catch (err) {
          console.error(`  Failed to upload gallery image ${i + 1}: ${err}`);
        }
      }

      // Patch the cruise document
      console.log(
        `  Patching ${cruiseId} with mainImage + ${galleryRefs.length} gallery images...`
      );
      await client
        .patch(cruiseId)
        .set({
          mainImage: {
            _type: "image",
            asset: { _type: "reference", _ref: mainAsset._id },
          },
          gallery: galleryRefs,
        })
        .commit();

      console.log(`  Done!`);
    } catch (err) {
      console.error(`  FAILED for ${slug}: ${err}`);
    }

    // Brief pause between cruises
    await sleep(500);
  }

  console.log("\n\nAll uploads complete!");
  console.log(
    "Future step: Replace these photos with professional photography."
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
