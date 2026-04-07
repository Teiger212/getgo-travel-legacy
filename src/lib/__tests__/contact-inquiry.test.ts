import { describe, expect, it } from "vitest"
import { buildInquiryEmail, getInquiryRecipients, isSpamSubmission } from "@/lib/contact-inquiry"
import type { ContactFormData } from "@/lib/schemas/contact"

const baseInquiry: ContactFormData = {
  email: "traveler@example.com",
  message: "We are planning a 3 day cruise in October for our family of four.",
  name: "Taylor Guest",
  phone: "+1 555 555 5555",
  product: "Heritage Line",
  attributionFirstTouch:
    '{"capturedAt":"2026-04-05T12:00:00.000Z","landingPath":"/","locale":"en","utmSource":"google"}',
  attributionLastTouch:
    '{"capturedAt":"2026-04-05T12:05:00.000Z","landingPath":"/contact","locale":"en","product":"Heritage Line","inquiryType":"cruise"}',
  submittedAt: 1_000,
  type: "cruise",
  website: "",
}

describe("contact inquiry helpers", () => {
  it("flags honeypot submissions as spam", () => {
    expect(
      isSpamSubmission({
        ...baseInquiry,
        website: "https://spam.invalid",
      }),
    ).toBe(true)
  })

  it("flags submissions that arrive too quickly", () => {
    expect(
      isSpamSubmission(
        {
          ...baseInquiry,
          submittedAt: 4_500,
        },
        5_000,
      ),
    ).toBe(true)
  })

  it("builds inquiry email content with the traveler context", () => {
    const email = buildInquiryEmail(baseInquiry)

    expect(email.subject).toContain("Taylor Guest")
    expect(email.subject).toContain("Heritage Line")
    expect(email.text).toContain("traveler@example.com")
    expect(email.text).toContain("3 day cruise")
    expect(email.text).toContain("First touch attribution")
    expect(email.text).toContain("UTM source: google")
    expect(email.text).toContain("Last touch attribution")
    expect(email.html).toContain("New Lantern Route inquiry")
    expect(email.html).toContain("Taylor Guest")
    expect(email.html).toContain("Attribution")
  })

  it("uses launch inbox defaults unless env overrides are set", () => {
    expect(getInquiryRecipients({} as NodeJS.ProcessEnv)).toEqual({
      from: "Lantern Route <hello@hello.lanternroute.com>",
      to: "hello@lanternroute.com",
    })

    expect(
      getInquiryRecipients({
        CONTACT_TO_EMAIL: "ops@lanternroute.com",
        RESEND_FROM_EMAIL: "sales@hello.lanternroute.com",
        RESEND_FROM_NAME: "GetGo Sales",
      }),
    ).toEqual({
      from: "GetGo Sales <sales@hello.lanternroute.com>",
      to: "ops@lanternroute.com",
    })
  })
})
