/**
 * Seed script: Import tour data into Sanity with image uploads for all locales.
 *
 * 1. Deletes ALL existing tour documents
 * 2. Seeds 8 EN docs with image uploads
 * 3. Seeds vi/zh/ko/ja docs sharing the same image assets (no re-upload)
 *
 * Usage:
 *   SANITY_API_TOKEN=<token> npx tsx scripts/seed-tours.ts
 */

import { createClient, type SanityAssetDocument } from "@sanity/client";
import { randomUUID } from "crypto";
import { tours } from "../src/data/tours";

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
// Locale translations (name + description only — everything else stays same)
// ---------------------------------------------------------------------------

const LOCALES = ["en", "vi", "zh", "ko", "ja"] as const;
type Locale = (typeof LOCALES)[number];

/** Translated tour names and descriptions per locale. */
const translations: Record<
  string,
  Record<Exclude<Locale, "en">, { name: string; description: string }>
> = {
  "best-of-vietnam-and-cambodia-15-day": {
    vi: {
      name: "Tinh Hoa Việt Nam & Campuchia 15 Ngày",
      description:
        "Khám phá trọn vẹn Việt Nam — từ phố cổ Hà Nội đến đồng bằng sông Cửu Long — rồi sang Campuchia chiêm ngưỡng đền Angkor Wat. Bạn sẽ du ngoạn vịnh Hạ Long, dạo phố đèn lồng Hội An và tham quan Phnom Penh.",
    },
    zh: {
      name: "越南柬埔寨精华15日游",
      description:
        "纵贯越南全境——从河内老城区到湄公河三角洲——再前往柬埔寨探索吴哥窟。您将畅游下龙湾、漫步会安古镇、游览金边。",
    },
    ko: {
      name: "베트남 & 캄보디아 베스트 15일",
      description:
        "하노이 구시가지에서 메콩 삼각주까지 베트남 전역을 여행한 후 캄보디아로 건너가 앙코르 와트를 탐험합니다. 하롱베이 크루즈, 호이안 등불 거리 산책, 프놈펜 관광이 포함됩니다.",
    },
    ja: {
      name: "ベトナム＆カンボジア ベスト15日間",
      description:
        "ハノイ旧市街からメコンデルタまでベトナムを縦断し、カンボジアのアンコールワットへ。ハロン湾クルーズ、ホイアンのランタン通り散策、プノンペン観光を満喫します。",
    },
  },
  "highlight-of-vietnam-and-cambodia-17-day": {
    vi: {
      name: "Điểm Nhấn Việt Nam & Campuchia 17 Ngày",
      description:
        "Hành trình 17 ngày khám phá những điểm đến nổi bật nhất của Việt Nam và Campuchia, từ vịnh Hạ Long hùng vĩ đến kỳ quan Angkor Wat.",
    },
    zh: {
      name: "越南柬埔寨亮点17日游",
      description:
        "17天深度游览越南与柬埔寨最精彩的目的地，从壮丽的下龙湾到世界奇迹吴哥窟。",
    },
    ko: {
      name: "베트남 & 캄보디아 하이라이트 17일",
      description:
        "17일간 베트남과 캄보디아의 하이라이트를 탐험합니다. 장엄한 하롱베이부터 세계 불가사의 앙코르 와트까지.",
    },
    ja: {
      name: "ベトナム＆カンボジア ハイライト17日間",
      description:
        "17日間でベトナムとカンボジアのハイライトを巡ります。壮大なハロン湾から世界遺産アンコールワットまで。",
    },
  },
  "best-vietnam-and-cambodia-16-day": {
    vi: {
      name: "Việt Nam & Campuchia Tuyệt Vời 16 Ngày",
      description:
        "Chuyến đi 16 ngày trải nghiệm tinh hoa hai đất nước, kết hợp văn hóa, lịch sử và cảnh quan thiên nhiên tuyệt đẹp.",
    },
    zh: {
      name: "越南柬埔寨精品16日游",
      description:
        "16天畅游两国精华，融合文化、历史与壮美自然风光。",
    },
    ko: {
      name: "베트남 & 캄보디아 베스트 16일",
      description:
        "16일간 두 나라의 정수를 경험합니다. 문화, 역사, 아름다운 자연 경관이 어우러진 여행.",
    },
    ja: {
      name: "ベトナム＆カンボジア ベスト16日間",
      description:
        "16日間で両国の魅力を満喫。文化・歴史・美しい自然が融合した旅。",
    },
  },
  "vietnam-cambodia-heritage-6-day-tour": {
    vi: {
      name: "Di Sản Việt Nam - Campuchia 6 Ngày",
      description:
        "Hành trình 6 ngày khám phá di sản văn hóa phong phú của Việt Nam và Campuchia, ghé thăm những di tích lịch sử và đền đài cổ kính.",
    },
    zh: {
      name: "越南柬埔寨文化遗产6日游",
      description:
        "6天探索越南与柬埔寨丰富的文化遗产，参观历史遗迹和古老寺庙。",
    },
    ko: {
      name: "베트남-캄보디아 유산 6일 투어",
      description:
        "6일간 베트남과 캄보디아의 풍부한 문화유산을 탐험하며 역사 유적과 고대 사원을 방문합니다.",
    },
    ja: {
      name: "ベトナム・カンボジア 文化遺産6日間",
      description:
        "6日間でベトナムとカンボジアの豊かな文化遺産を探訪。歴史的遺跡や古代寺院を訪れます。",
    },
  },
  "central-vietnam-to-angkor-wat-7-day": {
    vi: {
      name: "Miền Trung Việt Nam đến Angkor Wat 7 Ngày",
      description:
        "Từ bờ biển miền Trung Việt Nam đến kỳ quan Angkor Wat trong 7 ngày đầy ấn tượng, kết hợp biển, văn hóa và lịch sử.",
    },
    zh: {
      name: "越南中部至吴哥窟7日游",
      description:
        "从越南中部海岸到吴哥窟奇迹，7天精彩旅程融合海滩、文化与历史。",
    },
    ko: {
      name: "중부 베트남에서 앙코르 와트 7일",
      description:
        "베트남 중부 해안에서 앙코르 와트까지 7일간의 인상적인 여행. 해변, 문화, 역사가 어우러집니다.",
    },
    ja: {
      name: "中部ベトナムからアンコールワット7日間",
      description:
        "ベトナム中部の海岸からアンコールワットへ。ビーチ・文化・歴史が融合した7日間の旅。",
    },
  },
  "vietnam-cambodia-family-9-day-tour": {
    vi: {
      name: "Việt Nam - Campuchia Gia Đình 9 Ngày",
      description:
        "Chuyến đi 9 ngày dành cho gia đình, khám phá Việt Nam và Campuchia với hoạt động phù hợp mọi lứa tuổi.",
    },
    zh: {
      name: "越南柬埔寨家庭9日游",
      description:
        "9天家庭游，探索越南与柬埔寨，活动适合各年龄段。",
    },
    ko: {
      name: "베트남-캄보디아 가족 9일 투어",
      description:
        "9일간의 가족 여행으로 베트남과 캄보디아를 탐험합니다. 모든 연령대에 적합한 활동.",
    },
    ja: {
      name: "ベトナム＆カンボジア ファミリー9日間",
      description:
        "9日間のファミリー旅行でベトナムとカンボジアを探検。全年齢向けのアクティビティ。",
    },
  },
  "vietnam-cambodia-tropics-9-day-tour": {
    vi: {
      name: "Việt Nam - Campuchia Nhiệt Đới 9 Ngày",
      description:
        "Hành trình 9 ngày khám phá thiên nhiên nhiệt đới Việt Nam và Campuchia, từ rừng xanh đến bãi biển.",
    },
    zh: {
      name: "越南柬埔寨热带9日游",
      description:
        "9天探索越南与柬埔寨的热带自然风光，从丛林到海滩。",
    },
    ko: {
      name: "베트남-캄보디아 트로픽스 9일 투어",
      description:
        "9일간 베트남과 캄보디아의 열대 자연을 탐험합니다. 정글부터 해변까지.",
    },
    ja: {
      name: "ベトナム＆カンボジア トロピカル9日間",
      description:
        "9日間でベトナムとカンボジアの熱帯の自然を探訪。ジャングルからビーチまで。",
    },
  },
  "highlight-of-vietnam-and-cambodia-16-day": {
    vi: {
      name: "Điểm Nhấn Việt Nam & Campuchia 16 Ngày",
      description:
        "16 ngày trải nghiệm những điểm đến đẹp nhất Việt Nam và Campuchia, hành trình hoàn hảo kết hợp phiêu lưu và văn hóa.",
    },
    zh: {
      name: "越南柬埔寨亮点16日游",
      description:
        "16天体验越南与柬埔寨最美目的地，完美融合探险与文化之旅。",
    },
    ko: {
      name: "베트남 & 캄보디아 하이라이트 16일",
      description:
        "16일간 베트남과 캄보디아의 가장 아름다운 여행지를 경험합니다. 모험과 문화가 완벽히 조화된 여정.",
    },
    ja: {
      name: "ベトナム＆カンボジア ハイライト16日間",
      description:
        "16日間でベトナムとカンボジアの最も美しい目的地を体験。冒険と文化が完璧に融合した旅。",
    },
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function generateKey(): string {
  return randomUUID().replace(/-/g, "").slice(0, 12);
}

/** Map tour slug to a valid Sanity tourType value. */
function mapTourType(slug: string): string {
  if (slug.includes("family")) return "family";
  if (slug.includes("heritage")) return "cultural";
  if (slug.includes("tropics")) return "adventure";
  return "private"; // default for multi-day private tours
}

async function downloadImage(url: string): Promise<Buffer> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Failed to download ${url}: ${res.status} ${res.statusText}`
    );
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function uploadToSanity(
  buffer: Buffer,
  filename: string
): Promise<SanityAssetDocument> {
  return client.assets.upload("image", buffer, {
    filename,
    contentType: "image/jpeg",
  });
}

// ---------------------------------------------------------------------------
// Build document (shared for all locales)
// ---------------------------------------------------------------------------

function buildTourDoc(
  tour: (typeof tours)[number],
  locale: Locale,
  mainImageRef?: string
) {
  const isEN = locale === "en";
  const translated = !isEN ? translations[tour.slug]?.[locale] : undefined;

  return {
    _type: "tour" as const,
    _id: `tour-${tour.slug}-${locale}`,
    language: locale,
    name: translated?.name ?? tour.name,
    slug: { _type: "slug" as const, current: tour.slug },
    duration: tour.duration,
    durationDays: tour.durationDays,
    price: tour.price,
    priceNote: tour.priceNote,
    rating: tour.rating,
    reviewCount: tour.reviewCount,
    description: translated?.description ?? tour.description,
    featured: tour.featured,
    destinations: tour.destinations,
    countries: tour.countries,
    tourType: mapTourType(tour.slug),
    groupSize: tour.groupSize,
    highlights: tour.highlights,
    includes: tour.includes,
    excludes: tour.excludes,
    ...(tour.badge ? { badge: tour.badge } : {}),
    ...(mainImageRef
      ? {
          mainImage: {
            _type: "image" as const,
            asset: {
              _type: "reference" as const,
              _ref: mainImageRef,
            },
          },
        }
      : {}),
    itinerary: tour.itinerary.map((day) => ({
      _key: generateKey(),
      _type: "day",
      dayNumber: day.dayNumber,
      title: day.title,
      description: day.description || "",
      meals: day.meals || "",
      accommodation: day.accommodation || "",
    })),
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  // Step 1: Delete ALL existing tour documents
  console.log("Step 1: Deleting all existing tour documents...");
  const existingIds: string[] = await client.fetch(
    `*[_type == "tour"]._id`
  );
  if (existingIds.length > 0) {
    let tx = client.transaction();
    for (const id of existingIds) {
      tx = tx.delete(id);
    }
    await tx.commit();
    console.log(`  Deleted ${existingIds.length} tour documents.`);
  } else {
    console.log("  No existing tour documents found.");
  }

  // Step 2: Seed EN docs with image uploads, collect image refs
  console.log(`\nStep 2: Seeding ${tours.length} EN tours with images...`);
  const imageRefs: Record<string, string> = {};
  let created = 0;
  let errors = 0;

  for (const tour of tours) {
    try {
      console.log(`\n── ${tour.name} ──`);

      // Upload main image
      let mainImageRef: string | undefined;
      if (tour.imageUrl) {
        try {
          console.log(`  Downloading image: ${tour.imageUrl}`);
          const buffer = await downloadImage(tour.imageUrl);
          const asset = await uploadToSanity(buffer, `${tour.slug}.jpg`);
          mainImageRef = asset._id;
          imageRefs[tour.slug] = mainImageRef;
          console.log(`  Uploaded image: ${asset._id}`);
        } catch (imgErr) {
          console.warn(`  Warning: Failed to upload image: ${imgErr}`);
        }
      }

      const doc = buildTourDoc(tour, "en", mainImageRef);
      console.log(`  Creating: ${doc._id}`);
      await client.createOrReplace(doc);
      created++;
      console.log(`  OK — $${tour.price}, ${tour.durationDays} days`);
    } catch (err) {
      errors++;
      console.error(`  FAILED: ${err}`);
    }
  }

  // Step 3: Seed non-EN locales (reusing same image refs)
  const nonENLocales = LOCALES.filter((l) => l !== "en");
  console.log(
    `\nStep 3: Seeding ${nonENLocales.length} locales × ${tours.length} tours...`
  );

  for (const locale of nonENLocales) {
    console.log(`\n── Locale: ${locale} ──`);
    for (const tour of tours) {
      try {
        const mainImageRef = imageRefs[tour.slug];
        const doc = buildTourDoc(tour, locale, mainImageRef);
        console.log(`  Creating: ${doc._id}`);
        await client.createOrReplace(doc);
        created++;
      } catch (err) {
        errors++;
        console.error(`  FAILED ${tour.slug}-${locale}: ${err}`);
      }
    }
  }

  console.log(`\n${"=".repeat(50)}`);
  console.log(`Done! Created: ${created}, Errors: ${errors}`);
  console.log(`Expected: ${tours.length * LOCALES.length} documents total`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
