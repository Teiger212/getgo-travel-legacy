import { beforeEach, describe, expect, it, vi } from "vitest"

const SAMPLE_REACT = { type: "div", props: {}, key: null } as unknown as React.ReactElement

const mocks = vi.hoisted(() => ({
  isSpamSubmission: vi.fn(),
  verifyEmail: vi.fn(),
  resendSend: vi.fn(),
  ResendCtor: vi.fn(),
  clientFetch: vi.fn(),
  buildIdempotencyKey: vi.fn(),
  buildShortlistEmail1: vi.fn(),
  buildShortlistEmail2: vi.fn(),
  buildShortlistTrackUrl: vi.fn(),
  determineProductType: vi.fn(),
  getShortlistRecipients: vi.fn(),
  getShortlistUnsubscribeUrl: vi.fn(),
  cancelNurtureByEmail: vi.fn(),
  getOrCreatePersonForShortlist: vi.fn(),
  createShortlistNote: vi.fn(),
  updatePersonShortlistState: vi.fn(),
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

vi.mock("@/lib/twenty/person", () => ({
  getOrCreatePersonForShortlist: mocks.getOrCreatePersonForShortlist,
  createShortlistNote: mocks.createShortlistNote,
  updatePersonShortlistState: mocks.updatePersonShortlistState,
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

const FRESH_PERSON = {
  id: "person-1",
  leadSource: "SHORTLIST" as const,
  lastShortlistIdempotencyKey: null,
  lastShortlistAt: null,
  pendingResendEmail2Id: null,
}

function configureHappyPath() {
  mocks.isSpamSubmission.mockReturnValue(false)
  mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
  mocks.buildIdempotencyKey.mockReturnValue("idem-key-hex")
  mocks.determineProductType.mockReturnValue("cruise")
  mocks.getShortlistRecipients.mockReturnValue({
    from: "GetGo Travel <hello@send.getgotravel.com.vn>",
    replyTo: "hello@getgotravel.com.vn",
  })
  mocks.getShortlistUnsubscribeUrl.mockReturnValue(
    "https://www.getgotravel.com.vn/api/shortlist/unsubscribe?token=person-1",
  )
  mocks.buildShortlistTrackUrl.mockImplementation(
    (slug: string) => `https://www.getgotravel.com.vn/cruises/${slug}?utm_campaign=email1`,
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

  // Hydrate query is the only Sanity call now (products are CMS).
  mocks.clientFetch.mockResolvedValue(HYDRATED_ITEMS)

  mocks.getOrCreatePersonForShortlist.mockResolvedValue({ person: FRESH_PERSON, isNew: true })
  mocks.createShortlistNote.mockResolvedValue({ noteId: "note-1" })
  mocks.updatePersonShortlistState.mockResolvedValue(undefined)

  mocks.resendSend.mockResolvedValue({ data: { id: "resend-msg-1" }, error: null })

  mocks.cancelNurtureByEmail.mockResolvedValue({ cancelled: 0 })
}

beforeEach(() => {
  process.env.RESEND_API_KEY = "test-resend-key"
  resetRateLimitStore()

  for (const m of Object.values(mocks)) {
    if (typeof (m as { mockReset?: () => void }).mockReset === "function") {
      ;(m as { mockReset: () => void }).mockReset()
    }
  }
  mocks.ResendCtor.mockClear()
})

describe("sendShortlistEmailAction", () => {
  it("delivers Email 1 and schedules Email 2 on the happy path", async () => {
    configureHappyPath()
    mocks.resendSend
      .mockResolvedValueOnce({ data: { id: "resend-1" }, error: null })
      .mockResolvedValueOnce({ data: { id: "resend-2" }, error: null })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, personId: "person-1" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(2)
    expect(mocks.getOrCreatePersonForShortlist).toHaveBeenCalledTimes(1)
    expect(mocks.createShortlistNote).toHaveBeenCalledTimes(1)
  })

  it("ignores honeypot submissions without touching Twenty or Resend", async () => {
    configureHappyPath()
    mocks.isSpamSubmission.mockReturnValue(true)

    const result = await sendShortlistEmailAction({ ...VALID_INPUT, website: "bot-fill" })

    expect(result).toEqual({ success: true, delivered: false, ignoredAsSpam: true })
    expect(mocks.resendSend).not.toHaveBeenCalled()
    expect(mocks.getOrCreatePersonForShortlist).not.toHaveBeenCalled()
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
    expect(mocks.getOrCreatePersonForShortlist).not.toHaveBeenCalled()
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

    expect(result).toEqual({ success: true, delivered: true, personId: "person-1" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(4)
  })

  it("does not retry on persistent 400 errors and skips the post-send Twenty update", async () => {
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
    // Critical: don't write the idempotency key on failure — leaving it unset
    // lets the user retry without being silently dropped on replay.
    expect(mocks.updatePersonShortlistState).not.toHaveBeenCalled()
    // Note must NOT be written when Email 1 fails — otherwise the CRM ends up
    // with an orphan "shortlist sent" Note for an email that never went out.
    expect(mocks.createShortlistNote).not.toHaveBeenCalled()
  })

  it("writes pendingResendEmail2Id + lastShortlistIdempotencyKey + lastShortlistAt on success", async () => {
    configureHappyPath()
    mocks.resendSend
      .mockResolvedValueOnce({ data: { id: "resend-1" }, error: null })
      .mockResolvedValueOnce({ data: { id: "resend-2" }, error: null })

    await sendShortlistEmailAction(VALID_INPUT)

    expect(mocks.updatePersonShortlistState).toHaveBeenCalledTimes(1)
    const [personId, state] = mocks.updatePersonShortlistState.mock.calls[0] ?? []
    expect(personId).toBe("person-1")
    expect(state).toMatchObject({
      pendingResendEmail2Id: "resend-2",
      lastShortlistIdempotencyKey: "idem-key-hex",
    })
    expect(typeof state.lastShortlistAt).toBe("string")
    expect(Number.isNaN(Date.parse(state.lastShortlistAt))).toBe(false)
  })

  it("schedules Email 2 with scheduledAt: 'in 48 hours'", async () => {
    configureHappyPath()

    await sendShortlistEmailAction(VALID_INPUT)

    const secondCallArgs = mocks.resendSend.mock.calls[1]?.[0]
    expect(secondCallArgs).toMatchObject({ scheduledAt: "in 48 hours" })
    expect(mocks.resendSend.mock.calls[0]?.[0]?.scheduledAt).toBeUndefined()
  })

  it("dedupes a replay within the 24h window when idem keys match", async () => {
    configureHappyPath()

    // Existing Person with the same idem key, set 1h ago — within window.
    mocks.getOrCreatePersonForShortlist.mockResolvedValue({
      person: {
        id: "person-existing",
        leadSource: "SHORTLIST",
        lastShortlistIdempotencyKey: "idem-key-hex",
        lastShortlistAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        pendingResendEmail2Id: "resend-2",
      },
      isNew: false,
    })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, personId: "person-existing" })
    expect(mocks.resendSend).not.toHaveBeenCalled()
    expect(mocks.cancelNurtureByEmail).not.toHaveBeenCalled()
    expect(mocks.createShortlistNote).not.toHaveBeenCalled()
  })

  it("does NOT dedupe when the idem key matches but the timestamp is past the 24h window", async () => {
    configureHappyPath()

    mocks.getOrCreatePersonForShortlist.mockResolvedValue({
      person: {
        id: "person-stale",
        leadSource: "SHORTLIST",
        lastShortlistIdempotencyKey: "idem-key-hex",
        lastShortlistAt: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
        pendingResendEmail2Id: null,
      },
      isNew: false,
    })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, personId: "person-stale" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(2)
  })

  it("does NOT dedupe when the prior idem key is null (e.g. cancelled by unsubscribe)", async () => {
    configureHappyPath()

    mocks.getOrCreatePersonForShortlist.mockResolvedValue({
      person: {
        id: "person-cancelled",
        leadSource: "SHORTLIST",
        lastShortlistIdempotencyKey: null,
        lastShortlistAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        pendingResendEmail2Id: null,
      },
      isNew: false,
    })

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, personId: "person-cancelled" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(2)
  })

  it("reports success with null pendingResendEmail2Id when Email 2 scheduling fails", async () => {
    configureHappyPath()
    mocks.resendSend
      .mockResolvedValueOnce({ data: { id: "resend-1" }, error: null })
      .mockRejectedValueOnce(new Error("scheduler offline"))

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, personId: "person-1" })
    const [, state] = mocks.updatePersonShortlistState.mock.calls[0] ?? []
    expect(state).toMatchObject({
      pendingResendEmail2Id: null,
      lastShortlistIdempotencyKey: "idem-key-hex",
    })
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

  it("cancels prior nurture for the same email BEFORE creating a fresh Note (list-updated race guard)", async () => {
    configureHappyPath()
    mocks.cancelNurtureByEmail.mockResolvedValue({ cancelled: 1 })

    await sendShortlistEmailAction(VALID_INPUT)

    expect(mocks.cancelNurtureByEmail).toHaveBeenCalledWith(VALID_INPUT.email, "list_updated")

    // Cancel must run before the new Note is written.
    const cancelOrder = mocks.cancelNurtureByEmail.mock.invocationCallOrder[0] ?? Infinity
    const noteOrder = mocks.createShortlistNote.mock.invocationCallOrder[0] ?? -1
    expect(cancelOrder).toBeLessThan(noteOrder)
  })

  it("still proceeds with the send if cancel throws (best-effort)", async () => {
    configureHappyPath()
    mocks.cancelNurtureByEmail.mockRejectedValue(new Error("twenty flaky"))

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, personId: "person-1" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(2)
  })

  it("returns crm_unavailable when the Twenty get-or-create throws", async () => {
    configureHappyPath()
    mocks.getOrCreatePersonForShortlist.mockRejectedValue(new Error("twenty 503"))

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({
      success: false,
      error: "crm_unavailable",
      code: "transient",
    })
    expect(mocks.resendSend).not.toHaveBeenCalled()
  })

  it("still sends emails when the Note write fails (best-effort audit trail)", async () => {
    configureHappyPath()
    mocks.createShortlistNote.mockRejectedValue(new Error("twenty 500 on note"))

    const result = await sendShortlistEmailAction(VALID_INPUT)

    expect(result).toEqual({ success: true, delivered: true, personId: "person-1" })
    expect(mocks.resendSend).toHaveBeenCalledTimes(2)
  })
})
