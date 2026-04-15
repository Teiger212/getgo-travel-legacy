import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  cancelNurture: vi.fn(),
  clientFetch: vi.fn(),
}))

vi.mock("@/lib/shortlist/email-skip-check", () => ({
  cancelNurture: mocks.cancelNurture,
}))

vi.mock("@/sanity/lib/client", () => ({
  client: { fetch: mocks.clientFetch },
  sanityWriteClient: null,
  isSanityConfigured: true,
}))

import { GET, POST } from "@/app/api/shortlist/unsubscribe/route"

function getReq(query: string) {
  return new NextRequest(new URL(`https://test.local/api/shortlist/unsubscribe${query}`))
}

function postReq(query = "", body?: FormData) {
  return new NextRequest(
    new URL(`https://test.local/api/shortlist/unsubscribe${query}`),
    body
      ? {
          method: "POST",
          body,
        }
      : { method: "POST" },
  )
}

describe("GET /api/shortlist/unsubscribe", () => {
  beforeEach(() => {
    mocks.cancelNurture.mockReset()
    mocks.clientFetch.mockReset()
  })

  it("cancels and 302s to the locale-aware confirmation page (ok=1)", async () => {
    mocks.cancelNurture.mockResolvedValue({ cancelled: true })
    mocks.clientFetch.mockResolvedValue({ locale: "vi" })

    const res = await GET(getReq("?token=job-1"))

    expect(res.status).toBe(307)
    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.pathname).toBe("/vi/shortlist/unsubscribe")
    expect(parsed.searchParams.get("ok")).toBe("1")
    expect(mocks.cancelNurture).toHaveBeenCalledWith("job-1", "unsubscribe")
  })

  it("defaults to /shortlist/unsubscribe (no locale prefix) for en", async () => {
    mocks.cancelNurture.mockResolvedValue({ cancelled: true })
    mocks.clientFetch.mockResolvedValue({ locale: "en" })

    const res = await GET(getReq("?token=job-1"))

    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.pathname).toBe("/shortlist/unsubscribe")
    expect(parsed.searchParams.get("ok")).toBe("1")
  })

  it("treats already-terminal jobs as ok=1 (user's intent already satisfied)", async () => {
    mocks.cancelNurture.mockResolvedValue({ cancelled: false, reason: "already_terminal" })
    mocks.clientFetch.mockResolvedValue({ locale: "en" })

    const res = await GET(getReq("?token=already-cancelled"))

    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("ok")).toBe("1")
  })

  it("redirects with ok=0 when the token doesn't resolve to a job", async () => {
    mocks.cancelNurture.mockResolvedValue({ cancelled: false, reason: "not_found" })
    mocks.clientFetch.mockResolvedValue(null)

    const res = await GET(getReq("?token=bogus"))

    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("ok")).toBe("0")
  })

  it("redirects to ok=0 when token param is missing", async () => {
    const res = await GET(getReq(""))

    expect(res.status).toBe(307)
    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("ok")).toBe("0")
    expect(mocks.cancelNurture).not.toHaveBeenCalled()
  })
})

describe("POST /api/shortlist/unsubscribe (RFC 8058 one-click)", () => {
  beforeEach(() => {
    mocks.cancelNurture.mockReset()
    mocks.cancelNurture.mockResolvedValue({ cancelled: true })
  })

  it("returns 200 with empty body when token is in the query string", async () => {
    const res = await POST(postReq("?token=job-1"))

    expect(res.status).toBe(200)
    expect(await res.text()).toBe("")
    expect(mocks.cancelNurture).toHaveBeenCalledWith("job-1", "unsubscribe")
  })

  it("accepts token in the form body (RFC 8058 one-click payload)", async () => {
    const form = new FormData()
    form.append("token", "job-2")
    form.append("List-Unsubscribe", "One-Click")

    const res = await POST(postReq("", form))

    expect(res.status).toBe(200)
    expect(mocks.cancelNurture).toHaveBeenCalledWith("job-2", "unsubscribe")
  })

  it("returns 400 when no token is provided", async () => {
    const res = await POST(postReq(""))

    expect(res.status).toBe(400)
    expect(mocks.cancelNurture).not.toHaveBeenCalled()
  })
})
