// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import {
  captureAttributionState,
  hasTrackedQueryParams,
  parseAttributionSnapshot,
  readAttributionState,
  serializeAttributionSnapshot,
} from "@/lib/analytics/attribution"

describe("attribution helpers", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("captures first-touch and last-touch attribution while preserving the first touch", () => {
    const firstState = captureAttributionState({
      locale: "en",
      pathname: "/cruises/heritage-line",
      referrer: "https://google.com/search?q=ha+long+bay+cruise",
      search: "utm_source=google&utm_medium=cpc&utm_campaign=launch",
    })

    const secondState = captureAttributionState({
      locale: "en",
      pathname: "/contact",
      referrer: "https://www.getgotravel.com.vn/cruises/heritage-line",
      search: "product=heritage-line&type=cruise",
    })

    expect(firstState.firstTouch?.landingPath).toBe("/cruises/heritage-line")
    expect(firstState.lastTouch?.utmSource).toBe("google")
    expect(secondState.firstTouch?.landingPath).toBe("/cruises/heritage-line")
    expect(secondState.lastTouch?.landingPath).toBe("/contact")
    expect(secondState.lastTouch?.product).toBe("heritage-line")
    expect(secondState.lastTouch?.referrer).toBe(
      "https://www.getgotravel.com.vn/cruises/heritage-line",
    )
    expect(readAttributionState().firstTouch?.utmCampaign).toBe("launch")
  })

  it("serializes and parses attribution snapshots safely", () => {
    const snapshot = {
      capturedAt: "2026-04-05T12:00:00.000Z",
      landingPath: "/contact",
      locale: "en",
      utmSource: "newsletter",
    }

    const serialized = serializeAttributionSnapshot(snapshot)

    expect(parseAttributionSnapshot(serialized)).toEqual(snapshot)
    expect(parseAttributionSnapshot("not-json")).toBeNull()
  })

  it("detects tracked query params", () => {
    expect(hasTrackedQueryParams("utm_source=google")).toBe(true)
    expect(hasTrackedQueryParams("product=heritage-line&type=cruise")).toBe(false)
  })
})
