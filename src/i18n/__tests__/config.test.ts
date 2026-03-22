import { describe, expect, it } from "vitest"
import { defaultLocale, locales } from "@/i18n/config"

describe("i18n config", () => {
  it("locales contains exactly 5 languages", () => {
    expect(locales).toHaveLength(5)
  })

  it("locales contains en, vi, zh, ko, ja", () => {
    expect(locales).toEqual(["en", "vi", "zh", "ko", "ja"])
  })

  it("defaultLocale is en", () => {
    expect(defaultLocale).toBe("en")
  })

  it("en is the first locale (default prefix-less)", () => {
    expect(locales[0]).toBe("en")
  })
})
