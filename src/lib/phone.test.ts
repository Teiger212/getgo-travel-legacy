import { describe, expect, it } from "vitest"
import { findCountryByIso } from "@/lib/countries"
import { isValidE164, normalizePhone, splitE164 } from "@/lib/phone"

describe("normalizePhone", () => {
  it("returns undefined for undefined input", () => {
    expect(normalizePhone(undefined)).toBeUndefined()
  })

  it("returns undefined for empty string", () => {
    expect(normalizePhone("")).toBeUndefined()
  })

  it("returns undefined for whitespace-only string (collapses to empty)", () => {
    expect(normalizePhone("   ")).toBeUndefined()
  })

  it("passes through a clean E.164 string", () => {
    expect(normalizePhone("+84528983439")).toBe("+84528983439")
  })

  it("strips internal whitespace", () => {
    expect(normalizePhone("+84 528 983 439")).toBe("+84528983439")
  })

  it("strips dashes", () => {
    expect(normalizePhone("+84-528-983-439")).toBe("+84528983439")
  })

  it("strips parens", () => {
    expect(normalizePhone("+84(528)983439")).toBe("+84528983439")
  })

  it("strips a mix of formatting characters", () => {
    expect(normalizePhone("+84 (528) 983-439")).toBe("+84528983439")
  })

  it("does not strip the leading +", () => {
    expect(normalizePhone("+1234567")?.startsWith("+")).toBe(true)
  })
})

describe("isValidE164", () => {
  it("rejects undefined", () => {
    expect(isValidE164(undefined)).toBe(false)
  })

  it("rejects empty string", () => {
    expect(isValidE164("")).toBe(false)
  })

  it("rejects no leading +", () => {
    expect(isValidE164("84528983439")).toBe(false)
  })

  it("rejects local-format Vietnam (leading 0)", () => {
    expect(isValidE164("0528983439")).toBe(false)
  })

  it("rejects too few digits (6)", () => {
    expect(isValidE164("+123456")).toBe(false)
  })

  it("accepts the 7-digit lower bound", () => {
    expect(isValidE164("+1234567")).toBe(true)
  })

  it("accepts the 15-digit upper bound (E.164 max)", () => {
    expect(isValidE164("+123456789012345")).toBe(true)
  })

  it("rejects 16 digits (above E.164 max)", () => {
    expect(isValidE164("+1234567890123456")).toBe(false)
  })

  it("rejects a country code starting with 0", () => {
    expect(isValidE164("+0123456789")).toBe(false)
  })

  it("rejects a string with embedded letters", () => {
    expect(isValidE164("+849A1777131105")).toBe(false)
  })

  it("accepts a valid Vietnamese mobile in E.164", () => {
    expect(isValidE164("+84528983439")).toBe(true)
  })

  it("accepts an Israeli mobile in E.164", () => {
    expect(isValidE164("+972528983439")).toBe(true)
  })

  it("strips formatting before validating (passes for `+84 528-983 439`)", () => {
    expect(isValidE164("+84 528-983 439")).toBe(true)
  })
})

describe("splitE164", () => {
  it("falls back to default country (VN) on undefined", () => {
    const result = splitE164(undefined)
    expect(result.country.iso).toBe("VN")
    expect(result.local).toBe("")
  })

  it("falls back to VN on empty string", () => {
    expect(splitE164("").country.iso).toBe("VN")
  })

  it("falls back to VN on a string with no leading +", () => {
    const result = splitE164("84528983439")
    expect(result.country.iso).toBe("VN")
    expect(result.local).toBe("")
  })

  it("recognizes a 1-digit dial code (US +1)", () => {
    const result = splitE164("+12025550100")
    expect(result.country.dial).toBe("1")
    expect(result.local).toBe("2025550100")
  })

  it("recognizes a 2-digit dial code (UK +44)", () => {
    const result = splitE164("+447911123456")
    expect(result.country.iso).toBe("GB")
    expect(result.country.dial).toBe("44")
    expect(result.local).toBe("7911123456")
  })

  it("recognizes a 3-digit dial code (Israel +972) via longest-prefix match", () => {
    const result = splitE164("+972528983439")
    expect(result.country.iso).toBe("IL")
    expect(result.country.dial).toBe("972")
    expect(result.local).toBe("528983439")
  })

  it("recognizes Vietnam (+84) — used to be slot 1 in the curated list", () => {
    const result = splitE164("+84528983439")
    expect(result.country.iso).toBe("VN")
    expect(result.local).toBe("528983439")
  })

  it("strips whitespace and dashes before parsing", () => {
    const result = splitE164("+84 528-983 439")
    expect(result.country.iso).toBe("VN")
    expect(result.local).toBe("528983439")
  })

  it("preserves the unknown digits in `local` when no dial code matches", () => {
    // +999 is not in the curated list. Falls back to default country, but
    // the digits are kept so the user can see what was entered.
    const result = splitE164("+9991234567")
    expect(result.country.iso).toBe("VN") // fallback
    expect(result.local).toBe("9991234567")
  })

  it("returns a Country object with all expected fields populated", () => {
    const result = splitE164("+84528983439")
    expect(result.country).toEqual(findCountryByIso("VN"))
  })
})
