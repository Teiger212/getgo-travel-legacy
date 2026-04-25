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
