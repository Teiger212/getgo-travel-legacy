export const BASE_URL = "https://www.lanternroute.com"
export const TOURS_PAGE_SIZE = 24

export const LOCALE_TO_BCP47: Record<string, string> = {
  en: "en-US",
  vi: "vi-VN",
  zh: "zh-CN",
  ko: "ko-KR",
  ja: "ja-JP",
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

export const BRAND_CONFIG: Record<string, BrandConfig> = {
  "lanternroute.com": {
    name: "Lantern Route",
    email: "hello@lanternroute.com",
  },
  "www.lanternroute.com": {
    name: "Lantern Route",
    email: "hello@lanternroute.com",
  },
  // All *.vercel.app hostnames (production alias + per-deployment previews)
  // are handled uniformly by the suffix fallback in
  // getBrandConfigFromHostname → GETGO_CONFIG. Keeping a separate exact-key
  // entry here would let it drift out of sync with the GetGo overrides.
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  name: "Lantern Route",
  email: "hello@lanternroute.com",
}

const GETGO_CONFIG: BrandConfig = {
  name: "GetGo Travel",
  email: "info@getgotravel.com",
  heroHeadline: {
    en: "Vietnam, curated by your team in Hanoi.",
    vi: "Việt Nam, được tuyển chọn bởi đội ngũ của bạn tại Hà Nội.",
    zh: "越南，由您在河内的团队精心策划。",
    ko: "베트남, 하노이에 있는 당신의 팀이 엄선한 여행.",
    ja: "ベトナム、ハノイのあなたのチームが厳選した旅。",
  },
  heroSubheadline: {
    en: "Cruises, guided tours, and curated journeys — picked by locals who've actually sailed them.",
    vi: "Du thuyền, tour có hướng dẫn và những hành trình được tuyển chọn — lựa chọn bởi những người bản địa đã thực sự trải nghiệm.",
    zh: "邮轮、导游陪同旅游和精选行程 — 由真正体验过的本地人精心挑选。",
    ko: "크루즈, 가이드 투어, 엄선된 여행 — 실제로 경험한 현지인이 선별합니다.",
    ja: "クルーズ、ガイド付きツアー、厳選された旅 — 実際に体験した地元スタッフが選びました。",
  },
}

/** Pure function — no server/client deps. Safe to import anywhere. */
export function getBrandConfigFromHostname(hostname: string): BrandConfig {
  if (BRAND_CONFIG[hostname]) return BRAND_CONFIG[hostname]
  // Vercel previews (e.g. getgo-travel-abc123-teiger212s-projects.vercel.app)
  // show the GetGo Travel brand so demos to partners read naturally. Production
  // (lanternroute.com) stays on Lantern Route via the exact-match above.
  if (hostname.endsWith(".vercel.app")) return GETGO_CONFIG
  return DEFAULT_BRAND_CONFIG
}

/** Backward-compatible wrapper — returns just the brand display name. */
export function getBrandFromHostname(hostname: string): string {
  return getBrandConfigFromHostname(hostname).name
}

export const BRAND_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(BRAND_CONFIG).map(([host, cfg]) => [host, cfg.name]),
)

export const DEFAULT_BRAND = DEFAULT_BRAND_CONFIG.name
