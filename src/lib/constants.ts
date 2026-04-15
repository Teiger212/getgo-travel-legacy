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
}

export const BRAND_CONFIG: Record<string, BrandConfig> = {
  "getgo-travel.vercel.app": {
    name: "GetGo Travel",
    email: "info@getgotravel.com",
  },
  "lanternroute.com": {
    name: "Lantern Route",
    email: "hello@lanternroute.com",
  },
  "www.lanternroute.com": {
    name: "Lantern Route",
    email: "hello@lanternroute.com",
  },
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  name: "Lantern Route",
  email: "hello@lanternroute.com",
}

const GETGO_CONFIG: BrandConfig = {
  name: "GetGo Travel",
  email: "info@getgotravel.com",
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
