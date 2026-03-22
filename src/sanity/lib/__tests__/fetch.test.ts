import { beforeEach, describe, expect, it, vi } from "vitest"

// Hoist mock values so they can be mutated per test
const mockClientState = {
  isSanityConfigured: false as boolean,
  fetchFn: vi.fn(),
}

vi.mock("next/headers", () => ({
  draftMode: vi.fn().mockResolvedValue({ isEnabled: false }),
}))

vi.mock("@/sanity/lib/client", () => ({
  get isSanityConfigured() {
    return mockClientState.isSanityConfigured
  },
  get client() {
    if (!mockClientState.isSanityConfigured) return null
    return {
      fetch: mockClientState.fetchFn,
    }
  },
}))

describe("sanityFetch()", () => {
  beforeEach(() => {
    vi.resetModules()
    mockClientState.fetchFn.mockReset()
  })

  describe("when isSanityConfigured is false", () => {
    beforeEach(() => {
      mockClientState.isSanityConfigured = false
    })

    it("returns null without calling client", async () => {
      const { sanityFetch } = await import("@/sanity/lib/fetch")
      const result = await sanityFetch({ query: "*[_type == 'cruise']" })
      expect(result).toBeNull()
    })

    it("returns null for any query when not configured", async () => {
      const { sanityFetch } = await import("@/sanity/lib/fetch")
      const result = await sanityFetch<string[]>({
        query: "*[_type == 'tour']",
        params: { language: "en" },
        tags: ["tour"],
      })
      expect(result).toBeNull()
    })
  })

  describe("when isSanityConfigured is true", () => {
    beforeEach(() => {
      mockClientState.isSanityConfigured = true
    })

    it("calls client.fetch with correct query and params", async () => {
      mockClientState.fetchFn.mockResolvedValueOnce([{ _id: "1", name: "Test Cruise" }])
      const { sanityFetch } = await import("@/sanity/lib/fetch")

      const query = "*[_type == 'cruise']"
      const params = { language: "en" }
      await sanityFetch({ query, params, tags: ["cruise"] })

      expect(mockClientState.fetchFn).toHaveBeenCalledWith(
        query,
        params,
        expect.any(Object),
      )
    })

    it("passes revalidate and tags through to next options", async () => {
      mockClientState.fetchFn.mockResolvedValueOnce(null)
      const { sanityFetch } = await import("@/sanity/lib/fetch")

      await sanityFetch({
        query: "*[_type == 'tour']",
        params: {},
        revalidate: 60,
        tags: ["tour"],
      })

      expect(mockClientState.fetchFn).toHaveBeenCalledWith(
        "*[_type == 'tour']",
        {},
        expect.objectContaining({
          next: expect.objectContaining({ revalidate: 60, tags: ["tour"] }),
        }),
      )
    })
  })
})
