import { beforeEach, describe, expect, it, vi } from "vitest"

const SAMPLE_REACT = { type: "div", props: {}, key: null } as unknown as React.ReactElement

const mocks = vi.hoisted(() => ({
  isSpamSubmission: vi.fn(),
  verifyEmail: vi.fn(),
  resendSend: vi.fn(),
  ResendCtor: vi.fn(),
  clientFetch: vi.fn(),
  writeCreate: vi.fn(),
  writePatchSet: vi.fn(),
  writePatchCommit: vi.fn(),
  writePatch: vi.fn(),
  buildIdempotencyKey: vi.fn(),
  buildShortlistEmail1: vi.fn(),
  buildShortlistEmail2: vi.fn(),
  buildShortlistTrackUrl: vi.fn(),
  determineProductType: vi.fn(),
  getShortlistRecipients: vi.fn(),
  getShortlistUnsubscribeUrl: vi.fn(),
  cancelNurtureByEmail: vi.fn(),
}))

vi.mock("@emailcheck/email-validator-js", () => ({
  verifyEmail: mocks.verifyEmail,
}))

vi.mock("@/lib/contact-inquiry", () => ({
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

vi.mock("@/sanity/lib/client", () => ({
  client: { fetch: mocks.clientFetch },
  sanityWriteClient: {
    create: mocks.writeCreate,
    patch: mocks.writePatch,
  },
  isSanityConfigured: true,
}))

vi.mock("@/lib/shortlist-email", () => ({
  buildIdempotencyKey: mocks.buildIdempotencyKey,
  buildShortlistEmail1: mocks.buildShortlistEmail1,
  buildShortlistEmail2: mocks.buildShortlistEmail2,
  buildShortlistTrackUrl: mocks.buildShortlistTrackUrl,
  determineProductType: mocks.determineProductType,
  getShortlistRecipients: mocks.getShortlistRecipients,
  getShortlistUnsubscribeUrl: mocks.getShortlistUnsubscribeUrl,
}))

vi.mock("@/lib/shortlist/email-skip-check", () => ({
  cancelNurtureByEmail: mocks.cancelNurtureByEmail,
}))

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": "127.0.0.1" })),
}))

import { sendShortlistEmailAction } from "@/app/actions/shortlist"
import { resetRateLimitStore } from "@/lib/rate-limit"
import type { ShortlistEmailInput } from "@/lib/schemas/shortlist"

const HYDRATED_ITEMS = [
  {
    id: "cruise-1",
    slug: "halong-lux",
    productType: "cruise",
    name: "Halong Lux",
    price: 420,
    durationLabel: "2 days",
    regionLabel: "Ha Long Bay",
  },
]

const VALID_INPUT: ShortlistEmailInput = {
  email: "traveler@example.com",
  consent: true,
  locale: "en",
  state: {
    items: [
      {
        id: "cruise-1",
        slug: "halong-lux",
        productType: "cruise",
        savedAt: Date.now(),
      },
    ],
    locale: "en",
    version: 1,
  },
  website: "",
  submittedAt: Date.now() - 5000,
}

function configureHappyPath() {
  mocks.isSpamSubmission.mockReturnValue(false)
  mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
  mocks.buildIdempotencyKey.mockReturnValue("idem-key-hex")
  mocks.determineProductType.mockReturnValue("cruise")
  mocks.getShortlistRecipients.mockReturnValue({
    from: "Lantern Route <hello@hello.lanternroute.com>",
    replyTo: "hello@lanternroute.com",
  })
  mocks.getShortlistUnsubscribeUrl.mockReturnValue(
    "https://www.lanternroute.com/api/shortlist/unsubscribe?token=job-id",
  )
  mocks.buildShortlistTrackUrl.mockImplementation(
    (slug: string) => `https://www.lanternroute.com/cruises/${slug}?utm_campaign=email1`,
  )
  mocks.buildShortlistEmail1.mockResolvedValue({
    subject: "Your Ha Long Bay shortlist",
    react: SAMPLE_REACT,
    text: "plain text email 1",
  })
  mocks.buildShortlistEmail2.mockResolvedValue({
    subject: "Still deciding?",
    react: SAMPLE_REACT,
    text: "plain text email 2",
  })

  // First call: idempotency lookup → null. Second call: hydrate → items.
  mocks.clientFetch.mockImplementation((query: string) => {
    if (query.includes("idempotencyKey")) return Promise.resolve(null)
    return Promise.resolve(HYDRATED_ITEMS)
  })

  mocks.writeCreate.mockResolvedValue({ _id: "job-id" })
  mocks.writePatchCommit.mockResolvedValue({})
  mocks.writePatchSet.mockReturnValue({ commit: mocks.writePatchCommit })
  mocks.writePatch.mockReturnValue({ set: mocks.writePatchSet })

  mocks.resendSend.mockResolvedValue({ data: { id: "resend-msg-1" }, error: null })

  mocks.cancelNurtureByEmail.mockResolvedValue({ cancelled: 0 })
}

describe("sendShortlistEmailAction", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "test-resend-key"
    resetRateLimitStore()

    mocks.isSpamSubmission.mockReset()
    mocks.verifyEmail.mockReset()
    mocks.resendSend.mockReset()
    mocks.ResendCtor.mockClear()
    mocks.clientFetch.mockReset()
    mocks.writeCreate.mockReset()
    mocks.writePatchSet.mockReset()
    mocks.writePatchCommit.mockReset()
    mocks.writePatch.mockReset()
    mocks.buildIdempotencyKey.mockReset()
    mocks.buildShortlistEmail1.mockReset()
    mocks.buildShortlistEmail2.mockReset()
    mocks.buildShortlistTrackUrl.mockReset()
    mocks.determineProductType.mockReset()
    mocks.getShortlistRecipients.mockReset()
    mocks.getShortlistUnsubscribeUrl.mockReset()
    mocks.cancelNurtureByEmail.mockReset()
  })

  it("delivers Email 1 and schedules Email 2 on the happy path", async () => {
    configureHappyPath()
    mocks.resendSend
      .mockResolvedValueOnce({ data: { id: "resend-1" }, error: null })
      .mockResolvedValueOnce({ data: { id: "resend-2" }, error: null })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, jobId: "job-id" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(2)
    expect(mocks.writeCreate).toHaveBeenCalledTimes(1)
  })

  it("ignores honeypot submissions without calling Resend or Sanity", async () => {
    configureHappyPath()
    mocks.isSpamSubmission.mockReturnValue(true)

    const result = await sendShortlistEmailAction({ ...VALID_INPUT, website: "bot-fill" })

    expect(result).toEqual({ success: true, delivered: false, ignoredAsSpam: true })
    expect(mocks.resendSend).not.toHaveBeenCalled()
    expect(mocks.writeCreate).not.toHaveBeenCalled()
  })

  it("ignores submissions faster than the minimum age", async () => {
    configureHappyPath()
    mocks.isSpamSubmission.mockReturnValue(true)

    const result = await sendShortlistEmailAction({
      ...VALID_INPUT,
      submittedAt: Date.now(),
    })

    expect(result).toEqual({ success: true, delivered: false, ignoredAsSpam: true })
  })

  it("returns empty_shortlist when the items array is empty", async () => {
    configureHappyPath()

    const result = await sendShortlistEmailAction({
      ...VALID_INPUT,
      state: { ...VALID_INPUT.state, items: [] },
    })

    expect(result).toEqual({
      success: false,
      error: "empty_shortlist",
      code: "empty_shortlist",
    })
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it("rejects disposable or invalid-MX email addresses", async () => {
    configureHappyPath()
    mocks.verifyEmail.mockResolvedValue({ validMx: false, isDisposable: false })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({
      success: false,
      error: "invalid_email",
      code: "invalid_email",
    })
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it("retries transient 503 errors up to 3 times then succeeds", async () => {
    configureHappyPath()
    mocks.resendSend
      .mockResolvedValueOnce({ data: null, error: { statusCode: 503, message: "unavailable" } })
      .mockResolvedValueOnce({ data: null, error: { statusCode: 503, message: "unavailable" } })
      .mockResolvedValueOnce({ data: { id: "resend-1" }, error: null })
      .mockResolvedValueOnce({ data: { id: "resend-2" }, error: null })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, jobId: "job-id" })
    // 3 attempts for Email 1 + 1 attempt for Email 2
    expect(mocks.resendSend).toHaveBeenCalledTimes(4)
  })

  it("does not retry on persistent 400 errors and marks the job failed", async () => {
    configureHappyPath()
    mocks.resendSend.mockResolvedValue({
      data: null,
      error: { statusCode: 400, message: "bad request" },
    })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({
      success: false,
      error: "email1_failed:400",
      code: "persistent",
    })
    expect(mocks.resendSend).toHaveBeenCalledTimes(1)
    expect(mocks.writePatch).toHaveBeenCalledWith("job-id")
    expect(mocks.writePatchSet).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "failed_email1",
        cancelReason: "email1_failed:400",
      }),
    )
  })

  it("persists nurtureJob with populated fields on success", async () => {
    configureHappyPath()

    await sendShortlistEmailAction(VALID_INPUT)

    expect(mocks.writeCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        _type: "nurtureJob",
        email: "traveler@example.com",
        productType: "cruise",
        productIds: ["cruise-1"],
        productSlugs: ["halong-lux"],
        locale: "en",
        itemCount: 1,
        status: "pending",
        idempotencyKey: "idem-key-hex",
      }),
    )

    // Final patch writes resend IDs + scheduled status
    expect(mocks.writePatchSet).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: "scheduled",
        resendEmail1Id: "resend-msg-1",
        resendEmail2Id: "resend-msg-1",
      }),
    )
  })

  it("schedules Email 2 with scheduledAt: 'in 48 hours'", async () => {
    configureHappyPath()

    await sendShortlistEmailAction(VALID_INPUT)

    const secondCallArgs = mocks.resendSend.mock.calls[1]?.[0]
    expect(secondCallArgs).toMatchObject({ scheduledAt: "in 48 hours" })
    // Email 1 does NOT carry scheduledAt
    expect(mocks.resendSend.mock.calls[0]?.[0]?.scheduledAt).toBeUndefined()
  })

  it("de-duplicates a second submission within the idempotency window", async () => {
    configureHappyPath()

    // First call: idempotency lookup returns null, then hydrate runs.
    // Second call: idempotency lookup returns existing job → bail early.
    mocks.clientFetch.mockReset()
    mocks.clientFetch
      .mockImplementationOnce(() => Promise.resolve(null))
      .mockImplementationOnce(() => Promise.resolve(HYDRATED_ITEMS))
      .mockImplementationOnce(() => Promise.resolve({ _id: "existing-job" }))

    const first = await sendShortlistEmailAction(VALID_INPUT)
    expect(first).toEqual({ success: true, delivered: true, jobId: "job-id" })

    const sendsAfterFirst = mocks.resendSend.mock.calls.length
    const second = await sendShortlistEmailAction(VALID_INPUT)

    expect(second).toEqual({ success: true, delivered: true, jobId: "existing-job" })
    // No additional Resend calls on replay
    expect(mocks.resendSend.mock.calls.length).toBe(sendsAfterFirst)
    // Only one nurtureJob created across both calls
    expect(mocks.writeCreate).toHaveBeenCalledTimes(1)
  })

  it("reports scheduled_partial when Email 2 scheduling fails but Email 1 succeeded", async () => {
    configureHappyPath()
    mocks.resendSend
      .mockResolvedValueOnce({ data: { id: "resend-1" }, error: null })
      .mockRejectedValueOnce(new Error("scheduler offline"))

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, jobId: "job-id" })
    expect(mocks.writePatchSet).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: "scheduled_partial",
        resendEmail1Id: "resend-1",
        resendEmail2Id: null,
      }),
    )
  })

  it("sets List-Unsubscribe and List-Unsubscribe-Post headers on every send", async () => {
    configureHappyPath()

    await sendShortlistEmailAction(VALID_INPUT)

    for (const call of mocks.resendSend.mock.calls) {
      expect(call[0]?.headers).toMatchObject({
        "List-Unsubscribe": expect.stringContaining("unsubscribe"),
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      })
    }
  })

  it("cancels prior nurtureJobs for the same email before creating the new one", async () => {
    configureHappyPath()
    mocks.cancelNurtureByEmail.mockResolvedValue({ cancelled: 1 })

    await sendShortlistEmailAction(VALID_INPUT)

    expect(mocks.cancelNurtureByEmail).toHaveBeenCalledWith(VALID_INPUT.email, "list_updated")

    // Cancel must be invoked BEFORE the new job is created (list-updated race guard).
    const cancelOrder = mocks.cancelNurtureByEmail.mock.invocationCallOrder[0]
    const createOrder = mocks.writeCreate.mock.invocationCallOrder[0]
    expect(cancelOrder).toBeLessThan(createOrder)
  })

  it("still creates the new job if cancel throws (best-effort)", async () => {
    configureHappyPath()
    mocks.cancelNurtureByEmail.mockRejectedValue(new Error("sanity flaky"))

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, jobId: "job-id" })
    expect(mocks.writeCreate).toHaveBeenCalledTimes(1)
    expect(mocks.resendSend).toHaveBeenCalledTimes(2)
  })

  it("skips cancel on an idempotent replay (no list change, no stale nurture to cancel)", async () => {
    configureHappyPath()

    // Idempotency hit: first fetch returns an existing job, action bails early.
    mocks.clientFetch.mockReset()
    mocks.clientFetch.mockResolvedValueOnce({ _id: "existing-job" })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, jobId: "existing-job" })
    expect(mocks.cancelNurtureByEmail).not.toHaveBeenCalled()
    expect(mocks.writeCreate).not.toHaveBeenCalled()
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it("idempotency query excludes terminal statuses so cancelled jobs don't block fresh sends", async () => {
    // Regression guard: without the status filter, a user who cancels a
    // submission (list_updated / click / unsubscribe) then resubmits the same
    // shortlist within 24h would be silently short-circuited on the cancelled
    // doc. The GROQ query must reject cancelled/sent/failed/skipped status.
    configureHappyPath()

    await sendShortlistEmailAction(VALID_INPUT)

    const idempotencyQueryCall = mocks.clientFetch.mock.calls.find(
      ([query]) => typeof query === "string" && query.includes("idempotencyKey"),
    )
    expect(idempotencyQueryCall).toBeDefined()
    const queryStr = idempotencyQueryCall?.[0] as string
    expect(queryStr).toContain('"cancelled"')
    expect(queryStr).toContain('"sent"')
    expect(queryStr).toContain('"failed_email1"')
    expect(queryStr).toContain('"skipped"')
    expect(queryStr).toMatch(/!\(status in \[/)
  })
})
