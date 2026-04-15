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

/** Pure function — no server/client deps. Safe to import anywhere. */
export function getBrandConfigFromHostname(hostname: string): BrandConfig {
  return BRAND_CONFIG[hostname] ?? DEFAULT_BRAND_CONFIG
}

/** Backward-compatible wrapper — returns just the brand display name. */
export function getBrandFromHostname(hostname: string): string {
  return getBrandConfigFromHostname(hostname).name
}

export const BRAND_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(BRAND_CONFIG).map(([host, cfg]) => [host, cfg.name]),
)

export const DEFAULT_BRAND = DEFAULT_BRAND_CONFIG.name
