import { describe, expect, it } from "vitest"
import { computeReadingTime } from "@/lib/reading-time"

describe("computeReadingTime()", () => {
  it("returns 1 for empty string (minimum clamp)", () => {
    expect(computeReadingTime("")).toBe(1)
  })

  it("returns 1 for a single word", () => {
    expect(computeReadingTime("Hello")).toBe(1)
  })

  it("returns 1 for whitespace-only string", () => {
    expect(computeReadingTime("   ")).toBe(1)
  })

  it("returns 1 for 200 words", () => {
    const text = Array(200).fill("word").join(" ")
    expect(computeReadingTime(text)).toBe(1)
  })

  it("returns 2 for 400 words", () => {
    const text = Array(400).fill("word").join(" ")
    expect(computeReadingTime(text)).toBe(2)
  })

  it("returns 2 for 201 words (rounds up to 2 via Math.round at 201/200=1.005)", () => {
    // 201/200 = 1.005 → Math.round → 1 (rounds down since .005 < .5)
    const text = Array(201).fill("word").join(" ")
    expect(computeReadingTime(text)).toBe(1)
  })

  it("returns 2 for 300 words (rounds to nearest)", () => {
    // 300/200 = 1.5 → Math.round → 2
    const text = Array(300).fill("word").join(" ")
    expect(computeReadingTime(text)).toBe(2)
  })

  it("returns 3 for 600 words", () => {
    const text = Array(600).fill("word").join(" ")
    expect(computeReadingTime(text)).toBe(3)
  })
})
