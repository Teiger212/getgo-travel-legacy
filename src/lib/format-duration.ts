/**
 * Formats a trip duration into a localized display string.
 *
 * Numeric fields (`durationDays` on the parent doc + optional `durationNights`)
 * are the single source of truth for duration. This helper derives the display
 * string from them via next-intl's ICU-pluralized keys in the `durationFormat`
 * namespace. Previously the display string was a free-form `duration: string`
 * field on the translation docs, which could drift out of sync with the numeric
 * fields used for filtering and sorting.
 *
 * Caller contract: the `t` parameter must be bound to the `durationFormat`
 * namespace. In server components: `await getTranslations("durationFormat")`.
 * In client components: `useTranslations("durationFormat")`. Do NOT reuse the
 * `cruises` or `tours` translator — they don't have the required keys.
 *
 * Behavior:
 * - `days` null/undefined/<=0 → empty string (caller should handle this)
 * - `days === 1` and no nights → "Day trip"
 * - `nights > 0` → "{days} Days / {nights} Nights" (localized, plural-aware)
 * - otherwise → "{days} Days" (localized, plural-aware)
 */
export type DurationTranslator = (key: string, values?: Record<string, number>) => string

export function formatDuration(
  days: number | null | undefined,
  nights: number | null | undefined,
  t: DurationTranslator,
): string {
  if (days == null || days <= 0) return ""
  if (days === 1 && (nights == null || nights === 0)) return t("dayTrip")
  if (nights != null && nights > 0) return t("daysNights", { days, nights })
  return t("daysOnly", { days })
}
