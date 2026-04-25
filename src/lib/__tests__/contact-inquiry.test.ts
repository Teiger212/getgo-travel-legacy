import { describe, expect, it } from "vitest"
import { isSpamSubmission } from "@/lib/contact-inquiry"
import type { ContactFormData } from "@/lib/schemas/contact"

const baseInquiry: ContactFormData = {
  email: "traveler@example.com",
  message: "We are planning a 3 day cruise in October for our family of four.",
  name: "Taylor Guest",
  phone: "+1 555 555 5555",
  product: "Heritage Line",
  attributionFirstTouch: "",
  attributionLastTouch: "",
  submittedAt: 1_000,
  type: "cruise",
  website: "",
}

describe("isSpamSubmission", () => {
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

  it("allows submissions with empty honeypot and adequate dwell time", () => {
    expect(
      isSpamSubmission(
        {
          ...baseInquiry,
          submittedAt: 1_000,
        },
        10_000,
      ),
    ).toBe(false)
  })
})
