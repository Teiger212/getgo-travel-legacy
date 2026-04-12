import { describe, expect, it } from "vitest"
import { cn, readMultiParam } from "@/lib/utils"

describe("cn()", () => {
  it("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar")
  })

  it("deduplicates conflicting Tailwind classes (tailwind-merge)", () => {
    expect(cn("p-4", "p-2")).toBe("p-2")
  })

  it("handles falsy values gracefully", () => {
    expect(cn("foo", undefined, "bar")).toBe("foo bar")
  })

  it("handles clsx conditional objects", () => {
    expect(cn("foo", { bar: true, baz: false })).toBe("foo bar")
  })

  it("returns empty string with no args", () => {
    expect(cn()).toBe("")
  })
})

describe("readMultiParam()", () => {
  it("returns empty array when key missing", () => {
    expect(readMultiParam({}, "duration")).toEqual([])
  })

  it("returns empty array when value is undefined", () => {
    expect(readMultiParam({ duration: undefined }, "duration")).toEqual([])
  })

  it("parses a single string value", () => {
    expect(readMultiParam({ duration: "day" }, "duration")).toEqual(["day"])
  })

  it("splits comma-separated string", () => {
    expect(readMultiParam({ duration: "day,short,long" }, "duration")).toEqual([
      "day",
      "short",
      "long",
    ])
  })

  it("joins array values then splits on comma", () => {
    expect(readMultiParam({ duration: ["day", "short"] }, "duration")).toEqual(["day", "short"])
  })

  it("filters out empty strings from split", () => {
    expect(readMultiParam({ duration: "day,,short" }, "duration")).toEqual(["day", "short"])
  })

  it("handles array with comma-separated items", () => {
    expect(readMultiParam({ duration: ["day,short", "long"] }, "duration")).toEqual([
      "day",
      "short",
      "long",
    ])
  })
})
