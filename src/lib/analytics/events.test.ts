/**
 * @vitest-environment jsdom
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  trackQualifiedLead,
  trackShortlistCapture,
  trackShortlistEmailClick,
  trackShortlistSave,
  trackShortlistUnsubscribe,
} from "@/lib/analytics/events"

describe("analytics/events — shortlist + lead_source", () => {
  const gtag = vi.fn()

  beforeEach(() => {
    gtag.mockReset()
    Object.defineProperty(window, "gtag", {
      value: gtag,
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    Reflect.deleteProperty(window, "gtag")
  })

  describe("trackShortlistSave", () => {
    it("fires shortlist_save with action/product_type/product_slug and strips empties", () => {
      trackShortlistSave({
        locale: "en",
        pagePath: "/cruises",
        action: "add",
        productType: "cruise",
        productSlug: "halong-lux",
      })

      expect(gtag).toHaveBeenCalledTimes(1)
      const [verb, name, payload] = gtag.mock.calls[0]
      expect(verb).toBe("event")
      expect(name).toBe("shortlist_save")
      expect(payload).toEqual({
        locale: "en",
        page_path: "/cruises",
        action: "add",
        product_type: "cruise",
        product_slug: "halong-lux",
      })
    })

    it("passes through 'remove' action", () => {
      trackShortlistSave({
        locale: "vi",
        pagePath: "/vi/tours",
        action: "remove",
        productType: "tour",
        productSlug: "mekong-3d",
      })

      expect(gtag.mock.calls[0][2].action).toBe("remove")
      expect(gtag.mock.calls[0][2].product_type).toBe("tour")
    })
  })

  describe("trackShortlistCapture", () => {
    it("fires shortlist_capture with product_count and product_types", () => {
      trackShortlistCapture({
        locale: "en",
        pagePath: "/",
        productCount: 3,
        productTypes: "mixed",
      })

      const [, name, payload] = gtag.mock.calls[0]
      expect(name).toBe("shortlist_capture")
      expect(payload).toMatchObject({
        locale: "en",
        page_path: "/",
        product_count: 3,
        product_types: "mixed",
      })
    })

    it("carries attribution when provided", () => {
      trackShortlistCapture({
        locale: "en",
        pagePath: "/",
        productCount: 1,
        productTypes: "cruise",
        attribution: {
          firstTouch: {
            capturedAt: new Date().toISOString(),
            landingPath: "/",
            locale: "en",
            referrer: "google",
            utmSource: "google",
            utmMedium: "organic",
          },
          lastTouch: null,
        },
      })

      expect(gtag.mock.calls[0][2]).toMatchObject({
        attribution_source: "google",
        attribution_medium: "organic",
      })
    })
  })

  describe("trackShortlistEmailClick", () => {
    it("fires shortlist_email_click with job_id + UTM campaign", () => {
      trackShortlistEmailClick({
        locale: "en",
        pagePath: "/cruises/halong-lux",
        jobId: "job-123",
        productSlug: "halong-lux",
        utmCampaign: "email1",
      })

      const [, name, payload] = gtag.mock.calls[0]
      expect(name).toBe("shortlist_email_click")
      expect(payload).toMatchObject({
        job_id: "job-123",
        product_slug: "halong-lux",
        utm_campaign: "email1",
      })
    })

    it("does NOT include lead_source (that's only on qualified_lead)", () => {
      trackShortlistEmailClick({
        locale: "en",
        pagePath: "/cruises/halong-lux",
        jobId: "job-123",
      })

      expect(gtag.mock.calls[0][2]).not.toHaveProperty("lead_source")
    })
  })

  describe("trackShortlistUnsubscribe", () => {
    it("fires shortlist_unsubscribe with via=one_click | link", () => {
      trackShortlistUnsubscribe({
        locale: "en",
        pagePath: "/shortlist/unsubscribe",
        jobId: "job-123",
        via: "one_click",
      })

      const [, name, payload] = gtag.mock.calls[0]
      expect(name).toBe("shortlist_unsubscribe")
      expect(payload).toMatchObject({
        job_id: "job-123",
        via: "one_click",
      })
    })
  })

  describe("trackQualifiedLead with leadSource", () => {
    it("includes lead_source=shortlist when provided", () => {
      trackQualifiedLead({
        locale: "en",
        pagePath: "/contact",
        product: "Halong Lux",
        inquiryType: "cruise",
        leadSource: "shortlist",
      })

      const [, name, payload] = gtag.mock.calls[0]
      expect(name).toBe("qualified_lead")
      expect(payload).toMatchObject({
        lead_source: "shortlist",
        delivery_confirmed: true,
      })
    })

    it("strips lead_source when omitted (cleanPayload removes undefined)", () => {
      trackQualifiedLead({
        locale: "en",
        pagePath: "/contact",
        product: "Halong Lux",
        inquiryType: "cruise",
      })

      expect(gtag.mock.calls[0][2]).not.toHaveProperty("lead_source")
    })
  })

  describe("no-op safety", () => {
    it("silently no-ops when window.gtag is unavailable", () => {
      Reflect.deleteProperty(window, "gtag")

      expect(() =>
        trackShortlistSave({
          locale: "en",
          pagePath: "/",
          action: "add",
          productType: "cruise",
          productSlug: "halong-lux",
        }),
      ).not.toThrow()
    })
  })
})
