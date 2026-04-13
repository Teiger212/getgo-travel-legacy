// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next-intl", () => ({
  useLocale: () => "en",
}))

import { KEY } from "@/lib/shortlist/storage"
import { useShortlist } from "./use-shortlist"

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  localStorage.clear()
})

describe("useShortlist", () => {
  it("hydrates from readShortlist on mount", () => {
    const seeded = {
      items: [{ id: "a", slug: "alpha", productType: "cruise" as const, savedAt: 1 }],
      locale: "en" as const,
      version: 1 as const,
    }
    localStorage.setItem(KEY, JSON.stringify(seeded))
    const { result } = renderHook(() => useShortlist())
    expect(result.current.items).toHaveLength(1)
    expect(result.current.items[0]?.id).toBe("a")
    expect(result.current.hydrated).toBe(true)
  })

  it("toggleItem adds when absent and removes when present", () => {
    const { result } = renderHook(() => useShortlist())
    act(() => {
      result.current.toggleItem({ id: "x", slug: "xs", productType: "cruise" })
    })
    expect(result.current.items.map((i) => i.id)).toEqual(["x"])
    act(() => {
      result.current.toggleItem({ id: "x", slug: "xs", productType: "cruise" })
    })
    expect(result.current.items).toHaveLength(0)
  })

  it("toggleItem persists to storage", () => {
    const { result } = renderHook(() => useShortlist())
    act(() => {
      result.current.toggleItem({ id: "y", slug: "ys", productType: "tour" })
    })
    const raw = localStorage.getItem(KEY)
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw as string).items[0].id).toBe("y")
  })

  it("isSaved returns the correct boolean", () => {
    const { result } = renderHook(() => useShortlist())
    act(() => {
      result.current.toggleItem({ id: "z", slug: "zs", productType: "cruise" })
    })
    expect(result.current.isSaved("z")).toBe(true)
    expect(result.current.isSaved("nope")).toBe(false)
  })

  it("clear empties items and clears storage", () => {
    const { result } = renderHook(() => useShortlist())
    act(() => {
      result.current.toggleItem({ id: "k", slug: "ks", productType: "tour" })
    })
    expect(result.current.items).toHaveLength(1)
    act(() => {
      result.current.clear()
    })
    expect(result.current.items).toHaveLength(0)
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it("syncs across instances via the storage event", () => {
    const a = renderHook(() => useShortlist())
    const b = renderHook(() => useShortlist())

    act(() => {
      a.result.current.toggleItem({ id: "sync", slug: "ss", productType: "cruise" })
    })

    // Hook B does not auto-sync from a sibling React state update — it listens
    // for a `storage` event (which fires only when *another tab* writes).
    // Simulate that cross-tab notification.
    const next = {
      items: [{ id: "sync", slug: "ss", productType: "cruise", savedAt: Date.now() }],
      locale: "en",
      version: 1,
    }
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: KEY,
          newValue: JSON.stringify(next),
        }),
      )
    })

    expect(b.result.current.isSaved("sync")).toBe(true)
  })
})
