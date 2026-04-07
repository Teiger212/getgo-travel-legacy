export const BASE_URL = "https://www.lanternroute.com"
export const TOURS_PAGE_SIZE = 24

export const LOCALE_TO_BCP47: Record<string, string> = {
  en: "en-US",
  vi: "vi-VN",
  zh: "zh-CN",
  ko: "ko-KR",
  ja: "ja-JP",
}

export const BRAND_MAP: Record<string, string> = {
  "getgo-travel.vercel.app": "GetGo Travel",
  "lanternroute.com": "Lantern Route",
  "www.lanternroute.com": "Lantern Route",
}

export const DEFAULT_BRAND = "Lantern Route"

/** Pure function — no server/client deps. Safe to import anywhere. */
export function getBrandFromHostname(hostname: string): string {
  return BRAND_MAP[hostname] ?? DEFAULT_BRAND
}
