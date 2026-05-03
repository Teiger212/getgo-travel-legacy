import { describe, expect, it } from "vitest"
import { BASE_URL } from "@/lib/constants"
import { getAlternateLanguages } from "@/lib/i18n-metadata"

describe("getAlternateLanguages()", () => {
  it("returns an object with all 5 locale keys plus x-default", () => {
    const result = getAlternateLanguages("/cruises")
    expect(Object.keys(result)).toEqual(
      expect.arrayContaining(["en", "vi", "zh-Hans", "ko", "ja", "x-default"]),
    )
    expect(Object.keys(result)).toHaveLength(6)
  })

  it("en key has no locale prefix", () => {
    const result = getAlternateLanguages("/cruises")
    expect(result.en).toBe(`${BASE_URL}/cruises`)
  })

  it("vi key has /vi/ locale prefix", () => {
    const result = getAlternateLanguages("/cruises")
    expect(result.vi).toBe(`${BASE_URL}/vi/cruises`)
  })

  it("zh-Hans key has /zh/ locale prefix", () => {
    const result = getAlternateLanguages("/cruises")
    expect(result["zh-Hans"]).toBe(`${BASE_URL}/zh/cruises`)
  })

  it("ko key has /ko/ locale prefix", () => {
    const result = getAlternateLanguages("/cruises")
    expect(result.ko).toBe(`${BASE_URL}/ko/cruises`)
  })

  it("x-default equals the en (no-prefix) URL", () => {
    const result = getAlternateLanguages("/cruises")
    expect(result["x-default"]).toBe(result.en)
  })

  it("handles root path", () => {
    const result = getAlternateLanguages("/")
    expect(result.en).toBe(`${BASE_URL}/`)
    expect(result.vi).toBe(`${BASE_URL}/vi/`)
  })
})
