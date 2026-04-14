import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  cancelNurture: vi.fn(),
}))

vi.mock("@/lib/shortlist/email-skip-check", () => ({
  cancelNurture: mocks.cancelNurture,
}))

import { GET } from "@/app/api/shortlist/click/route"

function makeReq(query: string) {
  return new NextRequest(new URL(`https://test.local/api/shortlist/click${query}`))
}

describe("GET /api/shortlist/click", () => {
  beforeEach(() => {
    mocks.cancelNurture.mockReset()
    mocks.cancelNurture.mockResolvedValue({ cancelled: true })
  })

  it("calls cancelNurture(jobId, 'click') and 302s to the in-site `to`", async () => {
    const res = await GET(makeReq("?jobId=job-1&to=/cruises/halong-lux"))

    expect(res.status).toBe(302)
    const location = res.headers.get("location") ?? ""
    expect(location).toContain("/cruises/halong-lux")
    expect(mocks.cancelNurture).toHaveBeenCalledWith("job-1", "click")
  })

  it("redirects even when jobId is missing (no server error on malformed inbox links)", async () => {
    const res = await GET(makeReq("?to=/tours/mekong-3d"))

    expect(res.status).toBe(302)
    expect(res.headers.get("location")).toContain("/tours/mekong-3d")
    expect(mocks.cancelNurture).not.toHaveBeenCalled()
  })

  it("defends against open-redirect: external `to` falls back to /", async () => {
    const res = await GET(makeReq("?jobId=job-1&to=https%3A%2F%2Fevil.com%2Fphish"))

    expect(res.status).toBe(302)
    const location = res.headers.get("location") ?? ""
    const parsed = new URL(location)
    expect(parsed.hostname).toBe("test.local")
    expect(parsed.pathname).toBe("/")
  })

  it("defends against protocol-relative `to` (//evil.com) and falls back to /", async () => {
    const res = await GET(makeReq("?jobId=job-1&to=%2F%2Fevil.com"))

    expect(res.status).toBe(302)
    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.hostname).toBe("test.local")
    expect(parsed.pathname).toBe("/")
  })

  it("preserves utm_* params on the redirect target", async () => {
    const res = await GET(
      makeReq(
        "?jobId=job-1&to=/cruises/halong-lux&utm_source=shortlist&utm_medium=email&utm_campaign=email1&utm_content=halong-lux",
      ),
    )

    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("utm_source")).toBe("shortlist")
    expect(parsed.searchParams.get("utm_medium")).toBe("email")
    expect(parsed.searchParams.get("utm_campaign")).toBe("email1")
    expect(parsed.searchParams.get("utm_content")).toBe("halong-lux")
  })

  it("non-utm params on the request are not propagated to the redirect", async () => {
    const res = await GET(
      makeReq("?jobId=job-1&to=/cruises/halong-lux&foo=bar&utm_source=shortlist"),
    )

    const parsed = new URL(res.headers.get("location") ?? "")
    expect(parsed.searchParams.get("utm_source")).toBe("shortlist")
    expect(parsed.searchParams.get("foo")).toBeNull()
    expect(parsed.searchParams.get("jobId")).toBeNull()
  })
})
