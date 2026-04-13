import { render } from "@react-email/render"
import { describe, expect, it } from "vitest"
import type { ShortlistEmailItem } from "@/lib/shortlist-email"
import { ShortlistComparisonEmail } from "./shortlist-comparison"

const ITEMS: ShortlistEmailItem[] = [
  {
    id: "c1",
    slug: "halong-lux",
    productType: "cruise",
    name: "Halong Lux",
    price: 420,
    durationLabel: "2 days / 1 night",
    rating: 4.8,
    regionLabel: "Ha Long Bay",
  },
  {
    id: "c2",
    slug: "emperor",
    productType: "cruise",
    name: "Emperor Cruise",
    price: 380,
    durationLabel: "3 days / 2 nights",
    regionLabel: "Lan Ha Bay",
  },
]

function buildTrackUrl(slug: string) {
  return `https://example.test/cruises/${slug}?utm_source=shortlist&utm_medium=email&utm_campaign=email1&utm_content=${slug}`
}

describe("ShortlistComparisonEmail", () => {
  it("renders a Preview element for inbox preview text", async () => {
    const html = await render(
      ShortlistComparisonEmail({
        locale: "en",
        heading: "Here's what you saved",
        preheader: "Decision tips inside.",
        items: ITEMS,
        tipsHeading: "3 things to check",
        decisionTips: ["Tip A", "Tip B", "Tip C"],
        replyCta: "Reply to this email",
        viewDetailsLabel: "View details",
        unsubscribeLabel: "Unsubscribe",
        unsubscribeUrl: "https://example.test/unsubscribe?token=j1",
        trackUrl: buildTrackUrl,
      }),
    )
    // Preview text is rendered as hidden preheader text in the HTML
    expect(html).toContain("Decision tips inside.")
  })

  it("renders one section per item with name and deep link", async () => {
    const html = await render(
      ShortlistComparisonEmail({
        locale: "en",
        heading: "Here's what you saved",
        preheader: "p",
        items: ITEMS,
        tipsHeading: "Tips",
        decisionTips: [],
        replyCta: "Reply",
        viewDetailsLabel: "View details",
        unsubscribeLabel: "Unsubscribe",
        unsubscribeUrl: "https://example.test/u",
        trackUrl: buildTrackUrl,
      }),
    )
    expect(html).toContain("Halong Lux")
    expect(html).toContain("Emperor Cruise")
    expect(html).toContain("/cruises/halong-lux")
    expect(html).toContain("/cruises/emperor")
  })

  it("carries UTM parameters on deep links", async () => {
    const firstItem = ITEMS[0]
    if (!firstItem) throw new Error("test fixture error")
    const html = await render(
      ShortlistComparisonEmail({
        locale: "en",
        heading: "h",
        preheader: "p",
        items: [firstItem],
        tipsHeading: "Tips",
        decisionTips: [],
        replyCta: "r",
        viewDetailsLabel: "View details",
        unsubscribeLabel: "Unsubscribe",
        unsubscribeUrl: "https://example.test/u",
        trackUrl: buildTrackUrl,
      }),
    )
    expect(html).toContain("utm_source=shortlist")
    expect(html).toContain("utm_medium=email")
    expect(html).toContain("utm_campaign=email1")
    expect(html).toContain("utm_content=halong-lux")
  })

  it("renders unsubscribe link at the bottom", async () => {
    const html = await render(
      ShortlistComparisonEmail({
        locale: "en",
        heading: "h",
        preheader: "p",
        items: ITEMS,
        tipsHeading: "Tips",
        decisionTips: [],
        replyCta: "r",
        viewDetailsLabel: "v",
        unsubscribeLabel: "Unsubscribe",
        unsubscribeUrl: "https://example.test/unsubscribe?token=job_xyz",
        trackUrl: buildTrackUrl,
      }),
    )
    expect(html).toContain("https://example.test/unsubscribe?token=job_xyz")
    expect(html).toContain("Unsubscribe")
  })

  it("renders all supplied decision tips", async () => {
    const html = await render(
      ShortlistComparisonEmail({
        locale: "en",
        heading: "h",
        preheader: "p",
        items: ITEMS,
        tipsHeading: "3 things",
        decisionTips: ["First tip", "Second tip", "Third tip"],
        replyCta: "r",
        viewDetailsLabel: "v",
        unsubscribeLabel: "Unsubscribe",
        unsubscribeUrl: "https://example.test/u",
        trackUrl: buildTrackUrl,
      }),
    )
    expect(html).toContain("First tip")
    expect(html).toContain("Second tip")
    expect(html).toContain("Third tip")
    expect(html).toContain("3 things")
  })
})
