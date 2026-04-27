import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  findPersonByEmail: vi.fn(),
  findPersonById: vi.fn(),
  clearPersonShortlistCancellation: vi.fn(),
  resendCancel: vi.fn(),
  ResendCtor: vi.fn(),
}))

vi.mock("resend", () => ({
  Resend: class MockResend {
    emails = { cancel: mocks.resendCancel }
    constructor(apiKey: string) {
      mocks.ResendCtor(apiKey)
    }
  },
}))

vi.mock("@/lib/twenty/person", () => ({
  findPersonByEmail: mocks.findPersonByEmail,
  findPersonById: mocks.findPersonById,
  clearPersonShortlistCancellation: mocks.clearPersonShortlistCancellation,
}))

import { cancelNurtureByEmail, cancelNurtureByPersonId } from "@/lib/shortlist/email-skip-check"

beforeEach(() => {
  process.env.RESEND_API_KEY = "test-resend-key"
  mocks.findPersonByEmail.mockReset()
  mocks.findPersonById.mockReset()
  mocks.clearPersonShortlistCancellation.mockReset()
  mocks.resendCancel.mockReset()
  mocks.ResendCtor.mockClear()

  mocks.clearPersonShortlistCancellation.mockResolvedValue(undefined)
  mocks.resendCancel.mockResolvedValue({ data: null, error: null })
})

describe("cancelNurtureByPersonId", () => {
  it("no-ops with reason 'not_found' when the Person doesn't exist", async () => {
    mocks.findPersonById.mockResolvedValue(null)

    const result = await cancelNurtureByPersonId("person-1", "click")

    expect(result).toEqual({ cancelled: false, reason: "not_found" })
    expect(mocks.resendCancel).not.toHaveBeenCalled()
    expect(mocks.clearPersonShortlistCancellation).not.toHaveBeenCalled()
  })

  it("no-ops with reason 'nothing_pending' when the Person has no scheduled Email 2", async () => {
    mocks.findPersonById.mockResolvedValue({
      id: "person-1",
      pendingResendEmail2Id: null,
      lastShortlistIdempotencyKey: "k",
      lastShortlistAt: "2026-04-27T10:00:00Z",
    })

    const result = await cancelNurtureByPersonId("person-1", "click")

    expect(result).toEqual({ cancelled: false, reason: "nothing_pending" })
    expect(mocks.resendCancel).not.toHaveBeenCalled()
    expect(mocks.clearPersonShortlistCancellation).not.toHaveBeenCalled()
  })

  it("cancels the scheduled Email 2 in Resend and clears Twenty state on success", async () => {
    mocks.findPersonById.mockResolvedValue({
      id: "person-1",
      pendingResendEmail2Id: "resend-2",
      lastShortlistIdempotencyKey: "k",
      lastShortlistAt: "2026-04-27T10:00:00Z",
    })

    const result = await cancelNurtureByPersonId("person-1", "click")

    expect(result).toEqual({ cancelled: true })
    expect(mocks.resendCancel).toHaveBeenCalledWith("resend-2")
    expect(mocks.clearPersonShortlistCancellation).toHaveBeenCalledWith("person-1")
  })

  it("swallows Resend cancel errors and still clears Twenty state", async () => {
    mocks.findPersonById.mockResolvedValue({
      id: "person-1",
      pendingResendEmail2Id: "resend-2",
      lastShortlistIdempotencyKey: "k",
      lastShortlistAt: "2026-04-27T10:00:00Z",
    })
    mocks.resendCancel.mockRejectedValue(new Error("already sent"))

    const result = await cancelNurtureByPersonId("person-1", "manual")

    expect(result).toEqual({ cancelled: true })
    expect(mocks.clearPersonShortlistCancellation).toHaveBeenCalledWith("person-1")
  })

  it("returns lookup_failed when Twenty findPersonById throws", async () => {
    mocks.findPersonById.mockRejectedValue(new Error("twenty 503"))

    const result = await cancelNurtureByPersonId("person-1", "unsubscribe")

    expect(result).toEqual({ cancelled: false, reason: "lookup_failed" })
    expect(mocks.resendCancel).not.toHaveBeenCalled()
    expect(mocks.clearPersonShortlistCancellation).not.toHaveBeenCalled()
  })

  it("returns clear_failed when Twenty state-clear throws (resend cancel still attempted)", async () => {
    mocks.findPersonById.mockResolvedValue({
      id: "person-1",
      pendingResendEmail2Id: "resend-2",
      lastShortlistIdempotencyKey: "k",
      lastShortlistAt: "2026-04-27T10:00:00Z",
    })
    mocks.clearPersonShortlistCancellation.mockRejectedValue(new Error("twenty 500"))

    const result = await cancelNurtureByPersonId("person-1", "unsubscribe")

    expect(result).toEqual({ cancelled: false, reason: "clear_failed" })
    expect(mocks.resendCancel).toHaveBeenCalledWith("resend-2")
  })
})

describe("cancelNurtureByEmail", () => {
  it("returns {cancelled: 0} when no Person matches the email", async () => {
    mocks.findPersonByEmail.mockResolvedValue(null)

    const result = await cancelNurtureByEmail("nobody@example.com", "list_updated")

    expect(result).toEqual({ cancelled: 0 })
    expect(mocks.resendCancel).not.toHaveBeenCalled()
  })

  it("returns {cancelled: 0} when the Person has nothing pending (skips byPersonId chain)", async () => {
    mocks.findPersonByEmail.mockResolvedValue({
      id: "person-1",
      pendingResendEmail2Id: null,
      lastShortlistIdempotencyKey: "k",
      lastShortlistAt: "2026-04-27T10:00:00Z",
    })

    const result = await cancelNurtureByEmail("person@example.com", "list_updated")

    expect(result).toEqual({ cancelled: 0 })
    expect(mocks.findPersonById).not.toHaveBeenCalled()
    expect(mocks.resendCancel).not.toHaveBeenCalled()
  })

  it("cancels via cancelNurtureByPersonId and returns 1 on success", async () => {
    mocks.findPersonByEmail.mockResolvedValue({
      id: "person-1",
      pendingResendEmail2Id: "resend-2",
      lastShortlistIdempotencyKey: "k",
      lastShortlistAt: "2026-04-27T10:00:00Z",
    })
    mocks.findPersonById.mockResolvedValue({
      id: "person-1",
      pendingResendEmail2Id: "resend-2",
      lastShortlistIdempotencyKey: "k",
      lastShortlistAt: "2026-04-27T10:00:00Z",
    })

    const result = await cancelNurtureByEmail("user@example.com", "list_updated")

    expect(result).toEqual({ cancelled: 1 })
    expect(mocks.resendCancel).toHaveBeenCalledWith("resend-2")
    expect(mocks.clearPersonShortlistCancellation).toHaveBeenCalledWith("person-1")
  })

  it("normalizes email to lowercase/trimmed in the lookup", async () => {
    mocks.findPersonByEmail.mockResolvedValue(null)

    await cancelNurtureByEmail("  USER@Example.com  ", "list_updated")

    expect(mocks.findPersonByEmail).toHaveBeenCalledWith("user@example.com")
  })

  it("returns {cancelled: 0} when the Twenty lookup throws (best-effort)", async () => {
    mocks.findPersonByEmail.mockRejectedValue(new Error("twenty 503"))

    const result = await cancelNurtureByEmail("user@example.com", "list_updated")

    expect(result).toEqual({ cancelled: 0 })
  })
})
