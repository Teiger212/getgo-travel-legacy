import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  clientFetch: vi.fn(),
  writePatchSet: vi.fn(),
  writePatchCommit: vi.fn(),
  writePatch: vi.fn(),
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

vi.mock("@/sanity/lib/client", () => ({
  client: { fetch: mocks.clientFetch },
  sanityWriteClient: {
    patch: mocks.writePatch,
  },
  isSanityConfigured: true,
}))

import { cancelNurture, cancelNurtureByEmail } from "@/lib/shortlist/email-skip-check"

describe("cancelNurture", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "test-resend-key"
    mocks.clientFetch.mockReset()
    mocks.writePatch.mockReset()
    mocks.writePatchSet.mockReset()
    mocks.writePatchCommit.mockReset()
    mocks.resendCancel.mockReset()
    mocks.ResendCtor.mockClear()

    mocks.writePatchCommit.mockResolvedValue({})
    mocks.writePatchSet.mockReturnValue({ commit: mocks.writePatchCommit })
    mocks.writePatch.mockReturnValue({ set: mocks.writePatchSet })
  })

  it("no-ops with reason 'not_found' when the job doesn't exist", async () => {
    mocks.clientFetch.mockResolvedValue(null)

    const result = await cancelNurture("missing-id", "click")

    expect(result).toEqual({ cancelled: false, reason: "not_found" })
    expect(mocks.resendCancel).not.toHaveBeenCalled()
    expect(mocks.writePatch).not.toHaveBeenCalled()
  })

  it("no-ops on already-terminal jobs (status=cancelled|sent)", async () => {
    mocks.clientFetch.mockResolvedValueOnce({
      _id: "j1",
      status: "cancelled",
      resendEmail2Id: "r2",
    })
    const first = await cancelNurture("j1", "click")
    expect(first).toEqual({ cancelled: false, reason: "already_terminal" })

    mocks.clientFetch.mockResolvedValueOnce({
      _id: "j2",
      status: "sent",
      resendEmail2Id: "r2",
    })
    const second = await cancelNurture("j2", "click")
    expect(second).toEqual({ cancelled: false, reason: "already_terminal" })

    expect(mocks.resendCancel).not.toHaveBeenCalled()
    expect(mocks.writePatch).not.toHaveBeenCalled()
  })

  it("cancels scheduled Email 2 in Resend and patches Sanity status", async () => {
    mocks.clientFetch.mockResolvedValue({
      _id: "job-1",
      status: "scheduled",
      resendEmail2Id: "resend-2",
    })
    mocks.resendCancel.mockResolvedValue({ data: { id: "resend-2" }, error: null })

    const result = await cancelNurture("job-1", "click")

    expect(result).toEqual({ cancelled: true })
    expect(mocks.resendCancel).toHaveBeenCalledWith("resend-2")
    expect(mocks.writePatch).toHaveBeenCalledWith("job-1")
    expect(mocks.writePatchSet).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "cancelled",
        cancelReason: "click",
      }),
    )
  })

  it("swallows Resend cancel errors and still patches Sanity", async () => {
    mocks.clientFetch.mockResolvedValue({
      _id: "job-1",
      status: "scheduled",
      resendEmail2Id: "resend-2",
    })
    mocks.resendCancel.mockRejectedValue(new Error("already sent"))

    const result = await cancelNurture("job-1", "manual")

    expect(result).toEqual({ cancelled: true })
    expect(mocks.writePatchSet).toHaveBeenCalledWith(
      expect.objectContaining({ status: "cancelled", cancelReason: "manual" }),
    )
  })

  it("patches Sanity even when Email 2 was never scheduled (no resendEmail2Id)", async () => {
    mocks.clientFetch.mockResolvedValue({ _id: "job-1", status: "pending" })

    const result = await cancelNurture("job-1", "list_updated")

    expect(result).toEqual({ cancelled: true })
    expect(mocks.resendCancel).not.toHaveBeenCalled()
    expect(mocks.writePatchSet).toHaveBeenCalledWith(
      expect.objectContaining({ status: "cancelled", cancelReason: "list_updated" }),
    )
  })
})

describe("cancelNurtureByEmail", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "test-resend-key"
    mocks.clientFetch.mockReset()
    mocks.writePatch.mockReset()
    mocks.writePatchSet.mockReset()
    mocks.writePatchCommit.mockReset()
    mocks.resendCancel.mockReset()

    mocks.writePatchCommit.mockResolvedValue({})
    mocks.writePatchSet.mockReturnValue({ commit: mocks.writePatchCommit })
    mocks.writePatch.mockReturnValue({ set: mocks.writePatchSet })
    mocks.resendCancel.mockResolvedValue({ data: null, error: null })
  })

  it("returns {cancelled: 0} when no active jobs exist for the email", async () => {
    // First call: query for active jobs → empty
    mocks.clientFetch.mockResolvedValueOnce([])

    const result = await cancelNurtureByEmail("nobody@example.com", "list_updated")

    expect(result).toEqual({ cancelled: 0 })
    expect(mocks.resendCancel).not.toHaveBeenCalled()
  })

  it("cancels every active job for the email and returns the count", async () => {
    // Lookup → two active jobs
    mocks.clientFetch.mockResolvedValueOnce([{ _id: "j1" }, { _id: "j2" }])
    // Each cancelNurture re-queries the job doc
    mocks.clientFetch.mockResolvedValueOnce({
      _id: "j1",
      status: "scheduled",
      resendEmail2Id: "r-a",
    })
    mocks.clientFetch.mockResolvedValueOnce({
      _id: "j2",
      status: "scheduled_partial",
      resendEmail2Id: "r-b",
    })

    const result = await cancelNurtureByEmail("USER@Example.com", "list_updated")

    expect(result).toEqual({ cancelled: 2 })
    expect(mocks.resendCancel).toHaveBeenCalledTimes(2)
    expect(mocks.writePatch).toHaveBeenCalledWith("j1")
    expect(mocks.writePatch).toHaveBeenCalledWith("j2")
  })

  it("normalizes email to lowercase/trimmed in the lookup", async () => {
    mocks.clientFetch.mockResolvedValueOnce([])

    await cancelNurtureByEmail("  USER@Example.com  ", "list_updated")

    expect(mocks.clientFetch).toHaveBeenCalledWith(expect.stringContaining("nurtureJob"), {
      email: "user@example.com",
    })
  })
})
