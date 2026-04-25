import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createWalkInLead } from "@/app/actions/walk-in"

const VALID_INPUT = {
  staffPassword: "correct-horse",
  name: "Walk-in Customer",
  phone: "+84 90 000 0000",
  contactChannels: ["phone"],
  interest: "cruise",
  travelDates: "next month",
  pax: 4,
  note: "asked about Heritage Line",
} as const

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

describe("createWalkInLead", () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    process.env.STAFF_AUTH_PASSWORD = "correct-horse"
    process.env.N8N_WALKIN_WEBHOOK_URL = "https://n8n.example.com/webhook/walk-in"
    process.env.N8N_WALKIN_SECRET = "shared-secret"
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.STAFF_AUTH_PASSWORD
    delete process.env.N8N_WALKIN_WEBHOOK_URL
    delete process.env.N8N_WALKIN_SECRET
  })

  it("rejects unauthorized staff password without hitting the webhook", async () => {
    const result = await createWalkInLead({ ...VALID_INPUT, staffPassword: "wrong" })
    expect(result).toEqual({ success: false, error: "unauthorized" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("returns crm_not_configured when N8N env vars are missing", async () => {
    delete process.env.N8N_WALKIN_WEBHOOK_URL
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "crm_not_configured" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects schema when an email channel is selected without an email value", async () => {
    const result = await createWalkInLead({
      ...VALID_INPUT,
      contactChannels: ["email"],
      phone: undefined,
    })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects schema when a messenger channel is selected without a handle", async () => {
    const result = await createWalkInLead({
      ...VALID_INPUT,
      contactChannels: ["messenger"],
      phone: undefined,
    })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("posts the walk-in to the n8n webhook with the shared secret and returns personId", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_123" }))

    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: true, personId: "person_123" })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe("https://n8n.example.com/webhook/walk-in")
    expect((init as RequestInit).method).toBe("POST")
    expect((init as RequestInit).headers).toMatchObject({
      "X-Walkin-Secret": "shared-secret",
      "Content-Type": "application/json",
    })
    const body = JSON.parse((init as RequestInit).body as string)
    expect(body).toMatchObject({
      source: "walk_in",
      name: "Walk-in Customer",
      contactChannels: ["phone"],
      phone: "+84 90 000 0000",
      interest: "cruise",
      travelDates: "next month",
      groupSize: "4",
      note: "asked about Heritage Line",
    })
  })

  it("forwards phone, email, and messenger identifiers when their channels are selected", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_456" }))

    const result = await createWalkInLead({
      ...VALID_INPUT,
      contactChannels: ["phone", "email", "messenger"],
      phone: "+84 90 000 0000",
      email: "guest@example.com",
      messengerHandle: "facebook.com/guest",
    })
    expect(result).toEqual({ success: true, personId: "person_456" })

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body).toMatchObject({
      contactChannels: ["phone", "email", "messenger"],
      phone: "+84 90 000 0000",
      email: "guest@example.com",
      messengerHandle: "facebook.com/guest",
    })
  })

  it("surfaces a webhook 5xx as an http_<status> error", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(500, { error: "boom" }))
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "http_500" })
  })
})
