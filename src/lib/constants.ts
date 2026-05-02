export const BASE_URL = "https://www.getgotravel.com.vn"
export const TOURS_PAGE_SIZE = 24
export const BRAND_NAME = "GetGo Travel"
export const BRAND_EMAIL = "hello@getgotravel.com.vn"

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

export const DEFAULT_BRAND = BRAND_NAME
