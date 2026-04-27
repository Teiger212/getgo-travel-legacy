import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  cancelNurtureByPersonId: vi.fn(),
}))

vi.mock("@/lib/shortlist/email-skip-check", () => ({
  cancelNurtureByPersonId: mocks.cancelNurtureByPersonId,
}))

import { GET, POST } from "@/app/api/shortlist/unsubscribe/route"

function getReq(query: string) {
  return new NextRequest(new URL(`https://test.local/api/shortlist/unsubscribe${query}`))
}

function postReq(query = "", body?: FormData) {
  return new NextRequest(
    new URL(`https://test.local/api/shortlist/unsubscribe${query}`),
    body ? { method: "POST", body } : { method: "POST" },
  )
}

describe("GET /api/shortlist/unsubscribe", () => {
  beforeEach(() => {
    mocks.cancelNurtureByPersonId.mockReset()
  })

  it("cancels and 307s to /shortlist/unsubscribe?ok=1 on success", async () => {
    mocks.cancelNurtureByPersonId.mockResolvedValue({ cancelled: true })

    const res = await GET(getReq("?token=person-1"))

    expect(res.status).toBe(307)
    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.pathname).toBe("/shortlist/unsubscribe")
    expect(parsed.searchParams.get("ok")).toBe("1")
    expect(mocks.cancelNurtureByPersonId).toHaveBeenCalledWith("person-1", "unsubscribe")
  })

  it("treats nothing_pending as ok=1 (user's intent already satisfied)", async () => {
    mocks.cancelNurtureByPersonId.mockResolvedValue({
      cancelled: false,
      reason: "nothing_pending",
    })

    const res = await GET(getReq("?token=person-1"))

    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("ok")).toBe("1")
  })

  it("redirects with ok=0 when the token doesn't resolve to a Person", async () => {
    mocks.cancelNurtureByPersonId.mockResolvedValue({ cancelled: false, reason: "not_found" })

    const res = await GET(getReq("?token=bogus"))

    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("ok")).toBe("0")
  })

  it("redirects with ok=0 when token is missing", async () => {
    const res = await GET(getReq(""))

    expect(res.status).toBe(307)
    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("ok")).toBe("0")
    expect(mocks.cancelNurtureByPersonId).not.toHaveBeenCalled()
  })
})

describe("POST /api/shortlist/unsubscribe (RFC 8058 one-click)", () => {
  beforeEach(() => {
    mocks.cancelNurtureByPersonId.mockReset()
    mocks.cancelNurtureByPersonId.mockResolvedValue({ cancelled: true })
  })

  it("returns 200 when token is in the query string", async () => {
    const res = await POST(postReq("?token=person-1"))

    expect(res.status).toBe(200)
    expect(await res.text()).toBe("")
    expect(mocks.cancelNurtureByPersonId).toHaveBeenCalledWith("person-1", "unsubscribe")
  })

  it("accepts token in the form body (RFC 8058 one-click payload)", async () => {
    const form = new FormData()
    form.append("token", "person-2")
    form.append("List-Unsubscribe", "One-Click")

    const res = await POST(postReq("", form))

    expect(res.status).toBe(200)
    expect(mocks.cancelNurtureByPersonId).toHaveBeenCalledWith("person-2", "unsubscribe")
  })

  it("returns 400 when no token is provided", async () => {
    const res = await POST(postReq(""))

    expect(res.status).toBe(400)
    expect(mocks.cancelNurtureByPersonId).not.toHaveBeenCalled()
  })
})
