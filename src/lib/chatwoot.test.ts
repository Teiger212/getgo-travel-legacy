import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { submitContactToChatwoot } from "@/lib/chatwoot"

const ENV = {
  CHATWOOT_BASE_URL: "https://chat.example.com",
  CHATWOOT_ACCOUNT_ID: "1",
  CHATWOOT_CONTACT_FORM_INBOX_ID: "3",
  CHATWOOT_API_TOKEN: "test-token",
} as const

const VALID = {
  name: "Taylor Guest",
  email: "traveler@example.com",
  message: "We are planning a three day cruise.",
} as const

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

describe("submitContactToChatwoot", () => {
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("returns missing_config when any env var is unset", async () => {
    const result = await submitContactToChatwoot(VALID, { ...ENV, CHATWOOT_API_TOKEN: "" })
    expect(result).toEqual({ ok: false, reason: "missing_config" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("creates contact, conversation, and incoming message on the happy path", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          payload: { contact: { id: 11 }, contact_inbox: { source_id: "src-abc" } },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { id: 99 }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 1234 }))

    const result = await submitContactToChatwoot(VALID, ENV)
    expect(result).toEqual({ ok: true, conversationId: 99 })
    expect(fetchMock).toHaveBeenCalledTimes(3)

    const [contactUrl, contactInit] = fetchMock.mock.calls[0]
    expect(contactUrl).toBe("https://chat.example.com/api/v1/accounts/1/contacts")
    const contactBody = JSON.parse((contactInit as RequestInit).body as string)
    expect(contactBody).toMatchObject({
      inbox_id: 3,
      email: "traveler@example.com",
      name: "Taylor Guest",
    })
    expect((contactInit as RequestInit).headers).toMatchObject({
      api_access_token: "test-token",
    })

    const [convUrl, convInit] = fetchMock.mock.calls[1]
    expect(convUrl).toBe("https://chat.example.com/api/v1/accounts/1/conversations")
    expect(JSON.parse((convInit as RequestInit).body as string)).toMatchObject({
      source_id: "src-abc",
      inbox_id: 3,
      contact_id: 11,
      status: "open",
      additional_attributes: { mail_subject: "Contact form: Taylor Guest" },
    })

    const [msgUrl, msgInit] = fetchMock.mock.calls[2]
    expect(msgUrl).toBe("https://chat.example.com/api/v1/accounts/1/conversations/99/messages")
    expect(JSON.parse((msgInit as RequestInit).body as string)).toMatchObject({
      message_type: "incoming",
    })
  })

  it("includes phone and additional_attributes when provided", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse(200, {
          payload: { contact: { id: 1 }, contact_inbox: { source_id: "s" } },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { id: 2 }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 3 }))

    await submitContactToChatwoot(
      {
        ...VALID,
        phone: "+84 90 000 0000",
        product: "Heritage Line",
        type: "cruise",
        utmSource: "google",
      },
      ENV,
    )

    const contactBody = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(contactBody.phone_number).toBe("+84 90 000 0000")
    expect(contactBody.additional_attributes).toMatchObject({
      product: "Heritage Line",
      inquiry_type: "cruise",
      utm_source: "google",
    })

    const msgBody = JSON.parse(fetchMock.mock.calls[2][1].body as string)
    expect(msgBody.content).toContain("Phone: +84 90 000 0000")
    expect(msgBody.content).toContain("Product: Heritage Line")
  })

  it("looks up existing contact and reuses its source_id on a 422 collision", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(422, { message: "Email has already been taken" }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          payload: [
            {
              id: 77,
              contact_inboxes: [{ inbox: { id: 3 }, source_id: "existing-src" }],
            },
          ],
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { id: 555 }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 999 }))

    const result = await submitContactToChatwoot(VALID, ENV)
    expect(result).toEqual({ ok: true, conversationId: 555 })

    const convBody = JSON.parse(fetchMock.mock.calls[2][1].body as string)
    expect(convBody.source_id).toBe("existing-src")
    expect(convBody.contact_id).toBe(77)
  })

  it("mints a new contact_inbox when the existing contact has no inbox 3 binding", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(422, { message: "Email has already been taken" }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          payload: [{ id: 77, contact_inboxes: [{ inbox: { id: 2 }, source_id: "other" }] }],
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { id: 1, source_id: "minted" }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 555 }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 999 }))

    const result = await submitContactToChatwoot(VALID, ENV)
    expect(result).toEqual({ ok: true, conversationId: 555 })

    const ciCall = fetchMock.mock.calls[2]
    expect(ciCall[0]).toBe(
      "https://chat.example.com/api/v1/accounts/1/contacts/77/contactable_inboxes",
    )
    const ciBody = JSON.parse(ciCall[1].body as string)
    expect(ciBody.inbox_id).toBe(3)
    expect(typeof ciBody.source_id).toBe("string")
  })

  it("retries transient 503 contact create and succeeds on a later attempt", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(503, { error: "unavailable" }))
      .mockResolvedValueOnce(jsonResponse(503, { error: "unavailable" }))
      .mockResolvedValueOnce(
        jsonResponse(200, {
          payload: { contact: { id: 1 }, contact_inbox: { source_id: "s" } },
        }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { id: 2 }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 3 }))

    const result = await submitContactToChatwoot(VALID, ENV)
    expect(result).toEqual({ ok: true, conversationId: 2 })
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })

  it("returns delivery_failed on persistent non-transient failure", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(400, { error: "bad request" }))

    const result = await submitContactToChatwoot(VALID, ENV)
    expect(result).toEqual({ ok: false, reason: "delivery_failed" })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
