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
  resendSend: vi.fn(),
  ResendCtor: vi.fn(),
  cancelNurtureByEmail: vi.fn(),
}))

vi.mock("@emailcheck/email-validator-js", () => ({
  verifyEmail: mocks.verifyEmail,
}))

vi.mock("@/lib/contact-inquiry", () => ({
  buildInquiryEmail: mocks.buildInquiryEmail,
  getInquiryRecipients: mocks.getInquiryRecipients,
  isSpamSubmission: mocks.isSpamSubmission,
}))

vi.mock("resend", () => ({
  Resend: class MockResend {
    emails = { send: mocks.resendSend }
    constructor(apiKey: string) {
      mocks.ResendCtor(apiKey)
    }
  },
}))

vi.mock("@/lib/shortlist/email-skip-check", () => ({
  cancelNurtureByEmail: mocks.cancelNurtureByEmail,
}))

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "127.0.0.1" })),
}))

import { sendContactEmail } from "@/app/actions/contact"
import { resetRateLimitStore } from "@/lib/rate-limit"

const VALID_INPUT = {
  email: "traveler@example.com",
  message: "We are planning a three day cruise and need family cabin recommendations.",
  name: "Taylor Guest",
} as const

describe("sendContactEmail", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "test-resend-key"
    resetRateLimitStore()

    mocks.buildInquiryEmail.mockClear()
    mocks.getInquiryRecipients.mockClear()
    mocks.isSpamSubmission.mockReset()
    mocks.verifyEmail.mockReset()
    mocks.resendSend.mockReset()
    mocks.ResendCtor.mockClear()
    mocks.cancelNurtureByEmail.mockReset()
    mocks.cancelNurtureByEmail.mockResolvedValue({ cancelled: 0 })
  })

  it("returns a non-delivered success for spam submissions and does not hit delivery", async () => {
    mocks.isSpamSubmission.mockReturnValue(true)

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({
      success: true,
      delivered: false,
      ignoredAsSpam: true,
      qualifiedLead: false,
    })
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it("rejects disposable or invalid-MX email before delivery", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: false, isDisposable: false })

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({ success: false, error: "invalid_email" })
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it("fires the delivered/qualified result only after successful transport", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.resendSend.mockResolvedValue({ data: { id: "msg_123" }, error: null })

    const result = await sendContactEmail({
      ...VALID_INPUT,
      product: "Heritage Line",
      type: "cruise",
    })

    expect(result).toEqual({
      success: true,
      delivered: true,
      qualifiedLead: true,
    })
    expect(mocks.resendSend).toHaveBeenCalledTimes(1)
  })

  it("retries transient 503 failures and succeeds on a later attempt", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.resendSend
      .mockResolvedValueOnce({ data: null, error: { statusCode: 503, message: "unavailable" } })
      .mockResolvedValueOnce({ data: null, error: { statusCode: 503, message: "unavailable" } })
      .mockResolvedValueOnce({ data: { id: "msg_ok" }, error: null })

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({
      success: true,
      delivered: true,
      qualifiedLead: true,
    })
    expect(mocks.resendSend).toHaveBeenCalledTimes(3)
  })

  it("does not retry persistent 400 failures", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.resendSend.mockResolvedValue({
      data: null,
      error: { statusCode: 400, message: "bad request" },
    })

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({ success: false, error: "delivery_failed" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(1)
  })

  it("instantiates the Resend SDK with the env API key", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.resendSend.mockResolvedValue({ data: { id: "msg_123" }, error: null })

    await sendContactEmail(VALID_INPUT)

    expect(mocks.ResendCtor).toHaveBeenCalledWith("test-resend-key")
  })

  it("fires cancelNurtureByEmail after successful delivery (fire-and-forget)", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.resendSend.mockResolvedValue({ data: { id: "msg_123" }, error: null })

    await sendContactEmail(VALID_INPUT)

    expect(mocks.cancelNurtureByEmail).toHaveBeenCalledWith("traveler@example.com", "contact_form")
  })

  it("does not call cancelNurtureByEmail on delivery failure", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.resendSend.mockResolvedValue({
      data: null,
      error: { statusCode: 400, message: "bad request" },
    })

    await sendContactEmail(VALID_INPUT)

    expect(mocks.cancelNurtureByEmail).not.toHaveBeenCalled()
  })

  it("does not call cancelNurtureByEmail for spam submissions", async () => {
    mocks.isSpamSubmission.mockReturnValue(true)

    await sendContactEmail(VALID_INPUT)

    expect(mocks.cancelNurtureByEmail).not.toHaveBeenCalled()
  })

  it("swallows cancelNurtureByEmail failures (never fails the contact response)", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.resendSend.mockResolvedValue({ data: { id: "msg_123" }, error: null })
    mocks.cancelNurtureByEmail.mockRejectedValueOnce(new Error("sanity down"))

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, qualifiedLead: true })
  })
})
