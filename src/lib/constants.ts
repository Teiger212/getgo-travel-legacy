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
}

const GETGO_CONFIG: BrandConfig = {
  name: "GetGo Travel",
  email: "hello@getgotravel.com.vn",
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
