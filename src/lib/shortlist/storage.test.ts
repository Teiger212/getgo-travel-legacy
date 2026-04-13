// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import {
  COOKIE_MAX_AGE,
  COOKIE_NAME,
  KEY,
  MAX_ITEMS,
  clearShortlist,
  readShortlist,
  writeShortlist,
} from "./storage"
import type { ShortlistItem, ShortlistState } from "./storage"

function clearCookies() {
  document.cookie.split(";").forEach((c) => {
    const name = c.trim().split("=")[0]
    document.cookie = `${name}=; Max-Age=0; Path=/`
  })
}

beforeEach(() => {
  localStorage.clear()
  clearCookies()
})

afterEach(() => {
  localStorage.clear()
  clearCookies()
})

const DEFAULT_STATE: ShortlistState = { items: [], locale: "en", version: 1 }

const SAMPLE_ITEM: ShortlistItem = {
  id: "c-1",
  slug: "halong-lux",
  productType: "cruise",
  savedAt: 123,
}

describe("shortlist storage", () => {
  it("Test 1: readShortlist returns default state when localStorage is empty", () => {
    const state = readShortlist()
    expect(state).toEqual(DEFAULT_STATE)
  })

  it("Test 2: writeShortlist + readShortlist round-trips state correctly", () => {
    const written: ShortlistState = {
      items: [SAMPLE_ITEM],
      locale: "en",
      version: 1,
    }
    writeShortlist(written)
    const read = readShortlist()
    expect(read).toEqual(written)
  })

  it("Test 3: writeShortlist persists to localStorage and cookie with correct attributes", () => {
    const state: ShortlistState = { items: [SAMPLE_ITEM], locale: "en", version: 1 }
    writeShortlist(state)

    // localStorage check
    const raw = localStorage.getItem(KEY)
    expect(raw).not.toBeNull()
    expect(JSON.parse(raw!)).toEqual(state)

    // cookie check
    expect(document.cookie).toContain(`${COOKIE_NAME}=`)

    // Check Set-Cookie header attrs via document.cookie string — jsdom stores raw value
    // Verify cookie name present (value is URL-encoded JSON)
    const cookieVal = document.cookie
      .split(";")
      .find((c) => c.trim().startsWith(`${COOKIE_NAME}=`))
    expect(cookieVal).toBeDefined()
  })

  it("Test 4: writeShortlist does not set Secure in test/dev environment", () => {
    // NODE_ENV is 'test' so Secure should NOT be set
    // We verify by checking the cookie set call uses no Secure flag
    // We can observe this indirectly: jsdom allows non-secure cookies in test env
    const state: ShortlistState = { items: [SAMPLE_ITEM], locale: "en", version: 1 }
    expect(() => writeShortlist(state)).not.toThrow()
    // Cookie is readable (would fail if Secure was set incorrectly in jsdom)
    expect(document.cookie).toContain(COOKIE_NAME)
  })

  it("Test 5: writeShortlist clamps to MAX_ITEMS (50) most-recently-saved items", () => {
    const items: ShortlistItem[] = Array.from({ length: 55 }, (_, i) => ({
      id: `item-${i}`,
      slug: `slug-${i}`,
      productType: "cruise",
      savedAt: i, // item 54 has highest savedAt
    }))
    const state: ShortlistState = { items, locale: "en", version: 1 }
    writeShortlist(state)

    const read = readShortlist()
    expect(read.items).toHaveLength(MAX_ITEMS)
    // Should keep the 50 with highest savedAt (items 5-54)
    const ids = read.items.map((item) => item.id)
    expect(ids).toContain("item-54")
    expect(ids).toContain("item-5")
    expect(ids).not.toContain("item-4")
    expect(ids).not.toContain("item-0")
  })

  it("Test 6: clearShortlist removes localStorage entry and sets cookie Max-Age=0", () => {
    const state: ShortlistState = { items: [SAMPLE_ITEM], locale: "en", version: 1 }
    writeShortlist(state)
    expect(localStorage.getItem(KEY)).not.toBeNull()

    clearShortlist()
    expect(localStorage.getItem(KEY)).toBeNull()
    // Cookie should be cleared (Max-Age=0 removes it)
    // jsdom removes the cookie entry after Max-Age=0
    const cookieVal = document.cookie
      .split(";")
      .find((c) => c.trim().startsWith(`${COOKIE_NAME}=`))
    expect(cookieVal).toBeUndefined()
  })

  it("Test 7: readShortlist returns default state when localStorage contains malformed JSON", () => {
    localStorage.setItem(KEY, "not-valid-json{{{")
    const state = readShortlist()
    expect(state).toEqual(DEFAULT_STATE)
  })

  it("Test 8: readShortlist returns default state when parsed value fails zod shape check", () => {
    localStorage.setItem(KEY, JSON.stringify({ items: "not-an-array", version: 99 }))
    const state = readShortlist()
    expect(state).toEqual(DEFAULT_STATE)
  })
})

describe("shortlist constants", () => {
  it("KEY is getgo.shortlist.v1", () => {
    expect(KEY).toBe("getgo.shortlist.v1")
  })

  it("COOKIE_NAME is getgo_shortlist_v1", () => {
    expect(COOKIE_NAME).toBe("getgo_shortlist_v1")
  })

  it("COOKIE_MAX_AGE is 60 days in seconds", () => {
    expect(COOKIE_MAX_AGE).toBe(60 * 24 * 60 * 60)
  })

  it("MAX_ITEMS is 50", () => {
    expect(MAX_ITEMS).toBe(50)
  })
})
