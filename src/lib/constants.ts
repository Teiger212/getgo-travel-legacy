export const BASE_URL = "https://www.getgotravel.com.vn"
export const TOURS_PAGE_SIZE = 24

export const LOCALE_TO_BCP47: Record<string, string> = {
  en: "en-US",
  vi: "vi-VN",
  zh: "zh-CN",
  ko: "ko-KR",
  ja: "ja-JP",
}

/**
 * Resolve a locale code to its BCP-47 tag, falling back to the locale itself
 * for unknown codes. Use this wherever `Intl.*` or metadata needs a BCP-47
 * identifier (e.g. `toLocaleDateString`, OpenGraph `locale`).
 */
export function toBcp47(locale: string): string {
  return LOCALE_TO_BCP47[locale] ?? locale
}

export interface BrandConfig {
  name: string
  email: string
  /**
   * Optional per-locale overrides for the homepage hero copy. When present,
   * the home page prefers these over Sanity's `siteSettings.heroHeadline` /
   * `heroSubheadline`. Used for brand-integrated puns that don't translate
   * to another brand identity (e.g. the "lantern route" metaphor is specific
   * to Lantern Route — on GetGo previews we need neutral copy).
   */
  heroHeadline?: Record<string, string>
  heroSubheadline?: Record<string, string>
}

const GETGO_CONFIG: BrandConfig = {
  name: "GetGo Travel",
  email: "hello@getgotravel.com.vn",
  heroHeadline: {
    en: "Vietnam, curated by your team in Hanoi.",
    vi: "Việt Nam, được tuyển chọn bởi đội ngũ của bạn tại Hà Nội.",
    zh: "越南，由您在河内的团队精心策划。",
    ko: "베트남, 하노이에 있는 당신의 팀이 엄선한 여행.",
    ja: "ベトナム、ハノイのあなたのチームが厳選した旅。",
  },
  heroSubheadline: {
    en: "Cruises, guided tours, and curated journeys — picked by locals who know every route firsthand.",
    vi: "Du thuyền, tour có hướng dẫn và những hành trình được tuyển chọn — lựa chọn bởi những người bản địa am hiểu từng tuyến đường.",
    zh: "邮轮、导游陪同旅游和精选行程 — 由熟知每条路线的本地人精心挑选。",
    ko: "크루즈, 가이드 투어, 엄선된 여행 — 모든 경로를 직접 아는 현지인이 선별합니다.",
    ja: "クルーズ、ガイド付きツアー、厳選された旅 — すべてのルートを熟知した地元スタッフが選びました。",
  },
}

const LANTERN_ROUTE_CONFIG: BrandConfig = {
  name: "Lantern Route",
  email: "hello@lanternroute.com",
}

const BRAND_CONFIG: Record<string, BrandConfig> = {
  "getgotravel.com.vn": GETGO_CONFIG,
  "www.getgotravel.com.vn": GETGO_CONFIG,
  "lanternroute.com": LANTERN_ROUTE_CONFIG,
  "www.lanternroute.com": LANTERN_ROUTE_CONFIG,
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = GETGO_CONFIG

/** Pure function — no server/client deps. Safe to import anywhere. */
export function getBrandConfigFromHostname(hostname: string): BrandConfig {
  if (BRAND_CONFIG[hostname]) return BRAND_CONFIG[hostname]
  if (hostname.endsWith(".vercel.app")) return GETGO_CONFIG
  return DEFAULT_BRAND_CONFIG
}

export function getBrandFromHostname(hostname: string): string {
  return getBrandConfigFromHostname(hostname).name
}

export const DEFAULT_BRAND = DEFAULT_BRAND_CONFIG.name
