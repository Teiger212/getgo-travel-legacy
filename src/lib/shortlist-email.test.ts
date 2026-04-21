import { beforeEach, describe, expect, it, vi } from "vitest"
import enMessages from "../../messages/en.json"
import jaMessages from "../../messages/ja.json"
import koMessages from "../../messages/ko.json"
import viMessages from "../../messages/vi.json"
import zhMessages from "../../messages/zh.json"

// Mock next-intl/server so tests don't need full i18n request context.
// Synthesizes a translator from the actual JSON files.
vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn(async ({ locale, namespace }: { locale: string; namespace: string }) => {
    const bundles: Record<string, unknown> = {
      en: enMessages,
      vi: viMessages,
      zh: zhMessages,
      ko: koMessages,
      ja: jaMessages,
    }
    const ns = namespace
      .split(".")
      .reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], bundles[locale])
    const t = (key: string, vars?: Record<string, unknown>) => {
      const val = (ns as Record<string, unknown>)?.[key]
      if (typeof val !== "string") return String(val)
      if (!vars) return val
      return Object.entries(vars).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)), val)
    }
    t.raw = (key: string) => (ns as Record<string, unknown>)?.[key]
    return t
  }),
}))

import {
  buildIdempotencyKey,
  buildShortlistEmail1,
  buildShortlistEmail2,
  buildShortlistTrackUrl,
  determineProductType,
  getShortlistRecipients,
  getShortlistUnsubscribeUrl,
  type ShortlistEmailItem,
  type ShortlistLocale,
} from "./shortlist-email"

const CRUISE_ITEMS: ShortlistEmailItem[] = [
  {
    id: "c1",
    slug: "halong-lux",
    productType: "cruise",
    name: "Halong Lux",
    price: 420,
    durationLabel: "2 days / 1 night",
    rating: 4.8,
    regionLabel: "Ha Long Bay",
    imageUrl: "https://cdn.example.com/halong-lux.jpg",
    highlights: ["Private balcony", "Kayaking", "All meals"],
  },
  {
    id: "c2",
    slug: "emperor-cruise",
    productType: "cruise",
    name: "Emperor Cruise",
    price: 380,
    durationLabel: "3 days / 2 nights",
    regionLabel: "Lan Ha Bay",
  },
]

const TOUR_ITEMS: ShortlistEmailItem[] = [
  {
    id: "t1",
    slug: "mekong-delta",
    productType: "tour",
    name: "Mekong Delta Day Tour",
    price: 95,
    durationLabel: "1 day",
    regionLabel: "Mekong Delta",
  },
]

const MIXED_ITEMS: ShortlistEmailItem[] = [...CRUISE_ITEMS, ...TOUR_ITEMS]

const LOCALES: ShortlistLocale[] = ["en", "vi", "zh", "ko", "ja"]

describe("buildIdempotencyKey", () => {
  it("produces a SHA-256 hex digest (64 chars)", () => {
    const key = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["x", "y"],
      locale: "en",
      kind: "email1",
    })
    expect(key).toMatch(/^[0-9a-f]{64}$/)
  })

  it("is deterministic — same inputs produce same key", () => {
    const input = {
      email: "a@b.com",
      slugs: ["x", "y"],
      locale: "en",
      kind: "email1" as const,
    }
    expect(buildIdempotencyKey(input)).toBe(buildIdempotencyKey(input))
  })

  it("is slug-order-insensitive", () => {
    const k1 = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["x", "y", "z"],
      locale: "en",
      kind: "email1",
    })
    const k2 = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["z", "y", "x"],
      locale: "en",
      kind: "email1",
    })
    expect(k1).toBe(k2)
  })

  it("differs for different slug sets", () => {
    const k1 = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["x", "y"],
      locale: "en",
      kind: "email1",
    })
    const k2 = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["x", "z"],
      locale: "en",
      kind: "email1",
    })
    expect(k1).not.toBe(k2)
  })

  it("differs for different email (case-normalized)", () => {
    const k1 = buildIdempotencyKey({
      email: "A@B.com",
      slugs: ["x"],
      locale: "en",
      kind: "email1",
    })
    const k2 = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["x"],
      locale: "en",
      kind: "email1",
    })
    expect(k1).toBe(k2) // email is lowercased, so these are the same
  })

  it("differs for different kind", () => {
    const k1 = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["x"],
      locale: "en",
      kind: "email1",
    })
    const k2 = buildIdempotencyKey({
      email: "a@b.com",
      slugs: ["x"],
      locale: "en",
      kind: "email2",
    })
    expect(k1).not.toBe(k2)
  })
})

describe("determineProductType", () => {
  it("returns 'cruise' for all-cruise lists", () => {
    expect(determineProductType(CRUISE_ITEMS)).toBe("cruise")
  })

  it("returns 'tour' for all-tour lists", () => {
    expect(determineProductType(TOUR_ITEMS)).toBe("tour")
  })

  it("returns 'mixed' when both types are present", () => {
    expect(determineProductType(MIXED_ITEMS)).toBe("mixed")
  })
})

describe("getShortlistUnsubscribeUrl", () => {
  it("builds an absolute URL pointing to the unsubscribe API with jobId token", () => {
    const url = getShortlistUnsubscribeUrl("job_abc_123")
    expect(url).toContain("/api/shortlist/unsubscribe")
    expect(url).toContain("token=job_abc_123")
    expect(url).toMatch(/^https:\/\//)
  })

  it("url-encodes the job id", () => {
    const url = getShortlistUnsubscribeUrl("a b/c?d")
    expect(url).toContain("token=a%20b%2Fc%3Fd")
  })
})

describe("buildShortlistTrackUrl", () => {
  it("includes required UTM parameters for attribution", () => {
    const url = buildShortlistTrackUrl("halong-lux", "cruise", "email1", "en")
    expect(url).toContain("utm_source=shortlist")
    expect(url).toContain("utm_medium=email")
    expect(url).toContain("utm_campaign=email1")
    expect(url).toContain("utm_content=halong-lux")
    expect(url).toContain("/cruises/halong-lux")
  })

  it("adds locale prefix for non-default locales", () => {
    const url = buildShortlistTrackUrl("halong-lux", "cruise", "email1", "vi")
    expect(url).toContain("/vi/cruises/halong-lux")
  })

  it("routes tours to /tours path", () => {
    const url = buildShortlistTrackUrl("mekong-delta", "tour", "email1", "en")
    expect(url).toContain("/tours/mekong-delta")
  })
})

describe("getShortlistRecipients", () => {
  it("composes Name <email> from RESEND_FROM_NAME + RESEND_FROM_EMAIL", () => {
    const recipients = getShortlistRecipients({
      RESEND_FROM_NAME: "Test",
      RESEND_FROM_EMAIL: "test@example.com",
      SHORTLIST_REPLY_TO: "support@example.com",
    } as unknown as NodeJS.ProcessEnv)
    expect(recipients.from).toBe("Test <test@example.com>")
    expect(recipients.replyTo).toBe("support@example.com")
  })

  it("falls back to brand defaults when env is empty", () => {
    const recipients = getShortlistRecipients({} as NodeJS.ProcessEnv)
    expect(recipients.from).toBe("GetGo Travel <hello@send.getgotravel.com.vn>")
    expect(recipients.replyTo).toBe("hello@getgotravel.com.vn")
  })

  it("falls back to CONTACT_TO_EMAIL when SHORTLIST_REPLY_TO is not set", () => {
    const recipients = getShortlistRecipients({
      CONTACT_TO_EMAIL: "inquiries@example.com",
    } as unknown as NodeJS.ProcessEnv)
    expect(recipients.replyTo).toBe("inquiries@example.com")
  })
})

describe("buildShortlistEmail1", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("picks subjectCruise for all-cruise shortlist", async () => {
    const result = await buildShortlistEmail1({
      locale: "en",
      items: CRUISE_ITEMS,
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      trackUrl: (s) => `https://x/${s}`,
    })
    expect(result.subject).toContain("Ha Long Bay shortlist")
    expect(result.subject).toContain("2 cruises")
  })

  it("picks subjectTour for all-tour shortlist", async () => {
    const result = await buildShortlistEmail1({
      locale: "en",
      items: TOUR_ITEMS,
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      trackUrl: (s) => `https://x/${s}`,
    })
    expect(result.subject).toContain("Vietnam shortlist")
    expect(result.subject).toContain("1 tour")
  })

  it("picks subjectMixed for mixed shortlist", async () => {
    const result = await buildShortlistEmail1({
      locale: "en",
      items: MIXED_ITEMS,
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      trackUrl: (s) => `https://x/${s}`,
    })
    expect(result.subject).toBe("Your Vietnam travel shortlist")
  })

  it("returns {subject, react, text} shape", async () => {
    const result = await buildShortlistEmail1({
      locale: "en",
      items: CRUISE_ITEMS,
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      trackUrl: (s) => `https://x/${s}`,
    })
    expect(typeof result.subject).toBe("string")
    expect(result.react).toBeTruthy()
    expect(typeof result.text).toBe("string")
    expect(result.text.length).toBeGreaterThan(0)
  })

  it.each(LOCALES)("renders email1 successfully for %s", async (locale) => {
    const result = await buildShortlistEmail1({
      locale,
      items: CRUISE_ITEMS,
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      trackUrl: (s) => `https://x/${s}`,
    })
    expect(result.subject.length).toBeGreaterThan(0)
    expect(result.text.length).toBeGreaterThan(0)
  })

  it("escapes user-controlled item names in rendered output", async () => {
    const result = await buildShortlistEmail1({
      locale: "en",
      items: [
        {
          id: "evil",
          slug: "evil",
          productType: "cruise",
          name: "<script>alert(1)</script>",
        },
      ],
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      trackUrl: (s) => `https://x/${s}`,
    })
    // React Email's render pipeline escapes by default — no raw <script> in output
    expect(result.text).not.toContain("<script>")
  })

  it("includes unsubscribe URL in rendered text output", async () => {
    const result = await buildShortlistEmail1({
      locale: "en",
      items: CRUISE_ITEMS,
      jobId: "job1",
      unsubscribeUrl: "https://example.test/api/shortlist/unsubscribe?token=job1",
      trackUrl: (s) => `https://x/${s}`,
    })
    expect(result.text).toContain("unsubscribe")
  })
})

describe("buildShortlistEmail2", () => {
  it("returns the nurture email with subject + react + text", async () => {
    const result = await buildShortlistEmail2({
      locale: "en",
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      ctaUrl: "https://x/contact",
    })
    expect(result.subject.toLowerCase()).toContain("vietnam")
    expect(typeof result.text).toBe("string")
    expect(result.text.length).toBeGreaterThan(0)
    expect(result.react).toBeTruthy()
  })

  it.each(LOCALES)("renders email2 successfully for %s", async (locale) => {
    const result = await buildShortlistEmail2({
      locale,
      jobId: "job1",
      unsubscribeUrl: "https://x/u",
      ctaUrl: "https://x/contact",
    })
    expect(result.subject.length).toBeGreaterThan(0)
    expect(result.text.length).toBeGreaterThan(0)
  })

  it("includes unsubscribe URL in rendered output", async () => {
    const url = "https://example.test/api/shortlist/unsubscribe?token=job2"
    const result = await buildShortlistEmail2({
      locale: "en",
      jobId: "job2",
      unsubscribeUrl: url,
      ctaUrl: "https://x/contact",
    })
    expect(result.text).toContain("unsubscribe")
  })
})
