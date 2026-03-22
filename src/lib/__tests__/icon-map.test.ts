import { describe, expect, it } from "vitest"
import { getIcon } from "@/lib/icon-map"

describe("getIcon()", () => {
  it("returns a component for a known icon name", () => {
    const icon = getIcon("ShieldCheck")
    expect(icon).not.toBeNull()
    // Lucide icons are forwardRef objects, not plain functions
    expect(icon).toBeTruthy()
  })

  it("returns null for an unknown icon name", () => {
    expect(getIcon("NonExistent")).toBeNull()
  })

  it("returns a component for MapPin (spot check)", () => {
    const icon = getIcon("MapPin")
    expect(icon).not.toBeNull()
    expect(icon).toBeTruthy()
  })

  it("returns null for empty string", () => {
    expect(getIcon("")).toBeNull()
  })

  it("returns a component for Ship", () => {
    const icon = getIcon("Ship")
    expect(icon).not.toBeNull()
  })
})
