import { COUNTRIES, type Country, DEFAULT_COUNTRY_ISO, findCountryByIso } from "@/lib/countries"

// E.164: leading "+", country code starts 1-9, then 6-14 more digits.
// Tolerates whitespace/dashes/parens at validation time; callers normalize
// before sending downstream (Twenty's API is strict).
export const E164_REGEX = /^\+[1-9]\d{6,14}$/

export function normalizePhone(value: string | undefined): string | undefined {
  const cleaned = value?.replace(/[\s\-()]/g, "")
  return cleaned?.length ? cleaned : undefined
}

export function isValidE164(value: string | undefined): boolean {
  if (!value) return false
  const cleaned = normalizePhone(value)
  return Boolean(cleaned && E164_REGEX.test(cleaned))
}

/**
 * Splits an E.164 string back into a country + local-digits pair, used by
 * the PhoneField to seed its UI state from a composed value. Uses
 * longest-prefix matching against the curated COUNTRIES list — tries
 * 3-digit dial codes (e.g. +972 Israel) before 2-digit (+44 UK) before
 * 1-digit (+1 US/CA). Falls back to the project default (Vietnam) for
 * empty / unparseable input.
 */
export function splitE164(value: string | undefined): { country: Country; local: string } {
  const fallback = findCountryByIso(DEFAULT_COUNTRY_ISO) ?? COUNTRIES[0]
  if (!value || !value.startsWith("+")) return { country: fallback, local: "" }
  const digitsOnly = value.replace(/[\s\-()]/g, "").replace(/^\+/, "")
  for (const len of [3, 2, 1]) {
    const head = digitsOnly.slice(0, len)
    const country = COUNTRIES.find((c) => c.dial === head)
    if (country) {
      return { country, local: digitsOnly.slice(len) }
    }
  }
  return { country: fallback, local: digitsOnly }
}
