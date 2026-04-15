import { render } from "@react-email/render"
import { describe, expect, it } from "vitest"
import { ShortlistNurtureEmail } from "./shortlist-nurture"

describe("ShortlistNurtureEmail", () => {
  it("renders Preview, heading, body, CTA, and unsubscribe", async () => {
    const html = await render(
      ShortlistNurtureEmail({
        locale: "en",
        heading: "No pressure — just checking in",
        preheader: "We're here if you want to think out loud.",
        body: "Travelers usually spend a few weeks narrowing down.",
        cta: "Talk to our team",
        ctaUrl: "https://example.test/contact",
        unsubscribeLabel: "Unsubscribe",
        unsubscribeUrl: "https://example.test/unsubscribe?token=j2",
      }),
    )
    // Apostrophes get HTML-escaped to &#x27; by React Email — match the escaped form
    expect(html).toContain("We&#x27;re here if you want to think out loud.")
    expect(html).toContain("No pressure")
    expect(html).toContain("Travelers usually")
    expect(html).toContain("Talk to our team")
    expect(html).toContain("https://example.test/contact")
    expect(html).toContain("https://example.test/unsubscribe?token=j2")
  })
})
