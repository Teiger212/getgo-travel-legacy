import { describe, expect, it } from "vitest"
import { getLqip } from "@/lib/utils"

describe("getLqip()", () => {
  it("returns the lqip string when present", () => {
    const obj = { lqip: "data:image/png;base64,abc123" }
    expect(getLqip(obj)).toBe("data:image/png;base64,abc123")
  })

  it("returns undefined when lqip key is missing", () => {
    const obj = { name: "cruise" }
    expect(getLqip(obj)).toBeUndefined()
  })

  it("returns undefined when lqip is not a string (number)", () => {
    const obj = { lqip: 42 }
    expect(getLqip(obj)).toBeUndefined()
  })

  it("returns undefined when lqip is null", () => {
    const obj = { lqip: null }
    expect(getLqip(obj)).toBeUndefined()
  })

  it("returns undefined when lqip is an object (Sanity typegen default {})", () => {
    const obj = { lqip: {} }
    expect(getLqip(obj)).toBeUndefined()
  })

  it("returns undefined when passed null", () => {
    expect(getLqip(null)).toBeUndefined()
  })

  it("returns undefined when passed undefined", () => {
    expect(getLqip(undefined)).toBeUndefined()
  })

  it("returns undefined when passed a non-object primitive", () => {
    expect(getLqip("string-value")).toBeUndefined()
  })

  it("returns empty string when lqip is an empty string", () => {
    const obj = { lqip: "" }
    // empty string is typeof "string" — function returns it as-is
    expect(getLqip(obj)).toBe("")
  })
})
