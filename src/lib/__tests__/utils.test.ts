import { describe, expect, it } from "vitest"
import { cn } from "@/lib/utils"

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
