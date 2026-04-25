import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  isSpamSubmission: vi.fn(),
  verifyEmail: vi.fn(),
  submitContactToChatwoot: vi.fn(),
  cancelNurtureByEmail: vi.fn(),
}))

vi.mock("@emailcheck/email-validator-js", () => ({
  verifyEmail: mocks.verifyEmail,
}))

vi.mock("@/lib/contact-inquiry", () => ({
  isSpamSubmission: mocks.isSpamSubmission,
}))

vi.mock("@/lib/chatwoot", () => ({
  submitContactToChatwoot: mocks.submitContactToChatwoot,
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
    resetRateLimitStore()

    mocks.isSpamSubmission.mockReset()
    mocks.verifyEmail.mockReset()
    mocks.submitContactToChatwoot.mockReset()
    mocks.cancelNurtureByEmail.mockReset()
    mocks.cancelNurtureByEmail.mockResolvedValue({ cancelled: 0 })
  })

  it("returns a non-delivered success for spam submissions and does not hit Chatwoot", async () => {
    mocks.isSpamSubmission.mockReturnValue(true)

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({
      success: true,
      delivered: false,
      ignoredAsSpam: true,
      qualifiedLead: false,
    })
    expect(mocks.submitContactToChatwoot).not.toHaveBeenCalled()
  })

  it("rejects disposable or invalid-MX email before delivery", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: false, isDisposable: false })

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({ success: false, error: "invalid_email" })
    expect(mocks.submitContactToChatwoot).not.toHaveBeenCalled()
  })

  it("fires the delivered/qualified result only after Chatwoot accepts the inquiry", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.submitContactToChatwoot.mockResolvedValue({ ok: true, conversationId: 42 })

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
    expect(mocks.submitContactToChatwoot).toHaveBeenCalledTimes(1)
    expect(mocks.submitContactToChatwoot).toHaveBeenCalledWith(
      expect.objectContaining({
        name: VALID_INPUT.name,
        email: VALID_INPUT.email,
        message: VALID_INPUT.message,
        product: "Heritage Line",
        type: "cruise",
      }),
    )
  })

  it("returns delivery_failed when Chatwoot rejects the inquiry", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.submitContactToChatwoot.mockResolvedValue({ ok: false, reason: "delivery_failed" })

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({ success: false, error: "delivery_failed" })
  })

  it("returns delivery_failed when Chatwoot config is missing", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.submitContactToChatwoot.mockResolvedValue({ ok: false, reason: "missing_config" })

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({ success: false, error: "delivery_failed" })
  })

  it("fires cancelNurtureByEmail after successful delivery (fire-and-forget)", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.submitContactToChatwoot.mockResolvedValue({ ok: true, conversationId: 42 })

    await sendContactEmail(VALID_INPUT)

    expect(mocks.cancelNurtureByEmail).toHaveBeenCalledWith("traveler@example.com", "contact_form")
  })

  it("does not call cancelNurtureByEmail on delivery failure", async () => {
    mocks.isSpamSubmission.mockReturnValue(false)
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
    mocks.submitContactToChatwoot.mockResolvedValue({ ok: false, reason: "delivery_failed" })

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
    mocks.submitContactToChatwoot.mockResolvedValue({ ok: true, conversationId: 42 })
    mocks.cancelNurtureByEmail.mockRejectedValueOnce(new Error("sanity down"))

    const result = await sendContactEmail(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, qualifiedLead: true })
  })
})
