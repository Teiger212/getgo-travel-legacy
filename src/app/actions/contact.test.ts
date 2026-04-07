import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  buildInquiryEmail: vi.fn(() => ({
    html: "<p>Test inquiry</p>",
    subject: "Test inquiry",
    text: "Test inquiry",
  })),
  getInquiryRecipients: vi.fn(() => ({
    from: "Lantern Route <hello@hello.lanternroute.com>",
    to: "hello@lanternroute.com",
  })),
  isSpamSubmission: vi.fn(),
  verifyEmail: vi.fn(),
}))

vi.mock("@emailcheck/email-validator-js", () => ({
  verifyEmail: mocks.verifyEmail,
}))

vi.mock("@/lib/contact-inquiry", () => ({
  buildInquiryEmail: mocks.buildInquiryEmail,
  getInquiryRecipients: mocks.getInquiryRecipients,
  isSpamSubmission: mocks.isSpamSubmission,
}))

import { sendContactEmail } from "@/app/actions/contact"

describe("sendContactEmail", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "test-resend-key"

    mocks.buildInquiryEmail.mockClear()
    mocks.getInquiryRecipients.mockClear()
    mocks.isSpamSubmission.mockReset()
    mocks.verifyEmail.mockReset()

    global.fetch = vi.fn(async () => ({
      ok: true,
      text: async () => "",
    })) as unknown as typeof fetch
  })

  it("returns a non-delivered success for spam submissions and does not hit delivery", async () => {
    mocks.isSpamSubmission.mockReturnValue(true)

    const result = await sendContactEmail({
      email: "traveler@example.com",
      message: "We are planning a three day cruise and need family cabin recommendations.",
      name: "Taylor Guest",
    })

    expect(result).toEqual({
      success: true,
      delivered: false,
      ignoredAsSpam: true,
      qualifiedLead: false,
    })
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it("fires the delivered/qualified result only after successful transport", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({
      isDisposable: false,
      validMx: true,
    })

    const result = await sendContactEmail({
      email: "traveler@example.com",
      message: "We are planning a three day cruise and need family cabin recommendations.",
      name: "Taylor Guest",
      product: "Heritage Line",
      type: "cruise",
    })

    expect(result).toEqual({
      success: true,
      delivered: true,
      qualifiedLead: true,
    })
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })
})
