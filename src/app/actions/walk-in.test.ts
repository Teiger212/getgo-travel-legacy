import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  verifyEmail: vi.fn(),
}))

vi.mock("@/auth", () => ({
  auth: mocks.auth,
}))

vi.mock("@emailcheck/email-validator-js", () => ({
  verifyEmail: mocks.verifyEmail,
}))

import { createWalkInLead } from "@/app/actions/walk-in"

const VALID_INPUT = {
  firstName: "Walk-in",
  lastName: "Customer",
  phone: "+84528983439",
  contactChannels: ["phone"],
  interest: "cruise",
  travelDates: "next month",
  pax: 4,
  note: "asked about Heritage Line",
} as const

const SIGNED_IN_SESSION = { user: { email: "alice@getgotravel.com.vn" } }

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
    process.env.N8N_WALKIN_WEBHOOK_URL = "https://n8n.example.com/webhook/walk-in"
    process.env.N8N_WALKIN_SECRET = "shared-secret"
    delete process.env.VERCEL_ENV
    mocks.auth.mockReset()
    mocks.auth.mockResolvedValue(SIGNED_IN_SESSION)
    mocks.verifyEmail.mockReset()
    mocks.verifyEmail.mockResolvedValue({ validMx: true, isDisposable: false })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    delete process.env.N8N_WALKIN_WEBHOOK_URL
    delete process.env.N8N_WALKIN_SECRET
    delete process.env.VERCEL_ENV
  })

  it("rejects when running on a preview deploy without hitting the webhook or auth", async () => {
    process.env.VERCEL_ENV = "preview"
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "unauthorized" })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(mocks.auth).not.toHaveBeenCalled()
  })

  it("rejects unauthorized when production session is missing", async () => {
    process.env.VERCEL_ENV = "production"
    mocks.auth.mockResolvedValueOnce(null)
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "unauthorized" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("returns crm_not_configured when N8N env vars are missing", async () => {
    delete process.env.N8N_WALKIN_WEBHOOK_URL
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "crm_not_configured" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects schema when firstName is empty", async () => {
    const result = await createWalkInLead({ ...VALID_INPUT, firstName: "" })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects schema when firstName is a single character (below 2-char minimum)", async () => {
    const result = await createWalkInLead({ ...VALID_INPUT, firstName: "A" })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects schema when firstName exceeds the 30-char limit", async () => {
    const result = await createWalkInLead({
      ...VALID_INPUT,
      firstName: "A".repeat(31),
    })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects schema when firstName is whitespace-only (trimmed to empty)", async () => {
    const result = await createWalkInLead({ ...VALID_INPUT, firstName: "   " })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("accepts firstName at the 2-char lower bound", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_short" }))
    const result = await createWalkInLead({
      ...VALID_INPUT,
      firstName: "An",
      lastName: undefined,
    })
    expect(result).toEqual({ success: true, personId: "person_short" })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.firstName).toBe("An")
  })

  it("accepts firstName at the 30-char upper bound", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_long" }))
    const longName = "A".repeat(30)
    const result = await createWalkInLead({ ...VALID_INPUT, firstName: longName })
    expect(result).toEqual({ success: true, personId: "person_long" })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.firstName).toBe(longName)
    expect(body.firstName).toHaveLength(30)
  })

  it("rejects schema when lastName exceeds the 30-char limit", async () => {
    const result = await createWalkInLead({
      ...VALID_INPUT,
      lastName: "B".repeat(31),
    })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("accepts lastName at the 30-char upper bound", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_long_last" }))
    const longLast = "B".repeat(30)
    const result = await createWalkInLead({ ...VALID_INPUT, lastName: longLast })
    expect(result).toEqual({ success: true, personId: "person_long_last" })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.lastName).toBe(longLast)
    expect(body.lastName).toHaveLength(30)
  })

  it("accepts a single-name customer (firstName provided, lastName omitted)", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_mononym" }))
    const result = await createWalkInLead({
      ...VALID_INPUT,
      firstName: "Phương",
      lastName: undefined,
    })
    expect(result).toEqual({ success: true, personId: "person_mononym" })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.firstName).toBe("Phương")
    expect(body.lastName).toBeUndefined()
  })

  it("rejects schema when phone is in non-E.164 format (Vietnamese local 0...)", async () => {
    const result = await createWalkInLead({ ...VALID_INPUT, phone: "0528983439" })
    expect(result).toEqual({ success: false, error: "Invalid form data" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("rejects when verifyEmail flags the address as invalid MX or disposable", async () => {
    mocks.verifyEmail.mockResolvedValueOnce({ validMx: false, isDisposable: false })

    const result = await createWalkInLead({
      ...VALID_INPUT,
      contactChannels: ["phone", "email"],
      email: "guest@notarealdomain.zzz",
    })
    expect(result).toEqual({ success: false, error: "invalid_email" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("falls open when verifyEmail throws (transient DNS errors don't block submissions)", async () => {
    mocks.verifyEmail.mockRejectedValueOnce(new Error("ENOTFOUND"))
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_open" }))

    const result = await createWalkInLead({
      ...VALID_INPUT,
      contactChannels: ["phone", "email"],
      email: "guest@example.com",
    })
    expect(result).toEqual({ success: true, personId: "person_open" })
  })

  it("splits the E.164 phone into country code + national number for Twenty's primaryPhone fields", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_split_il" }))

    await createWalkInLead({
      ...VALID_INPUT,
      phone: "+972528983439", // Israel — 3-digit dial code
    })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.phoneCountryCode).toBe("+972")
    expect(body.phoneNationalNumber).toBe("528983439")
    // Composed `phone` is no longer on the wire.
    expect(body.phone).toBeUndefined()
  })

  it("omits phoneCountryCode and phoneNationalNumber when no phone is provided", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_no_phone" }))

    await createWalkInLead({
      ...VALID_INPUT,
      contactChannels: ["email"],
      phone: undefined,
      email: "guest@example.com",
    })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.phone).toBeUndefined()
    expect(body.phoneCountryCode).toBeUndefined()
    expect(body.phoneNationalNumber).toBeUndefined()
  })

  it("strips whitespace and dashes from a valid E.164 phone before forwarding", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_clean" }))

    await createWalkInLead({ ...VALID_INPUT, phone: "+84 528-983 (439)" })
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.phoneCountryCode).toBe("+84")
    expect(body.phoneNationalNumber).toBe("528983439")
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
      // Wire shape aligned with Twenty's typed enum values + numeric groupSize
      // and split phone parts. The composed E.164 `phone` field is intentionally
      // NOT on the wire — n8n composes from the parts if needed.
      leadSource: "WALK_IN",
      actor: "alice@getgotravel.com.vn",
      firstName: "Walk-in",
      lastName: "Customer",
      contactChannels: ["phone"],
      phoneCountryCode: "+84",
      phoneNationalNumber: "528983439",
      interest: "CRUISE",
      travelDates: "next month",
      groupSize: 4,
      note: "asked about Heritage Line",
    })
    // Post-migration cleanup: legacy fields gone.
    expect(body.source).toBeUndefined()
    expect(body.phone).toBeUndefined()
  })

  it("forwards phone, email, and messenger identifiers when their channels are selected", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_456" }))

    const result = await createWalkInLead({
      ...VALID_INPUT,
      contactChannels: ["phone", "email", "messenger"],
      phone: "+84528983439",
      email: "guest@example.com",
      messengerHandle: "facebook.com/guest",
    })
    expect(result).toEqual({ success: true, personId: "person_456" })

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body).toMatchObject({
      contactChannels: ["phone", "email", "messenger"],
      phoneCountryCode: "+84",
      phoneNationalNumber: "528983439",
      email: "guest@example.com",
      messengerHandle: "facebook.com/guest",
    })
    expect(body.phone).toBeUndefined()
  })

  it("uses a placeholder actor when running in local dev with no session", async () => {
    mocks.auth.mockResolvedValueOnce(null)
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { personId: "person_dev" }))

    await createWalkInLead(VALID_INPUT)
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string)
    expect(body.actor).toBe("local-dev@unknown")
  })

  it("returns internal_payload_error if the wire-shape zod parse fails (defense-in-depth)", async () => {
    // Force the runtime check to fail by feeding the form an actor email that
    // bypasses TS via a non-Workspace session — the wire schema requires a
    // non-empty actor, but we can simulate a corrupted construction by mocking
    // auth() to return a session with an empty-string email.
    mocks.auth.mockResolvedValueOnce({ user: { email: "" } })

    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "internal_payload_error" })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("surfaces the body's error code on a 4xx response (n8n contract)", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(422, {
        error: "INVALID_PHONE_NUMBER",
        errorDetail: "Provided phone number is invalid NOT-A-PHONE",
      }),
    )
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "INVALID_PHONE_NUMBER" })
  })

  it("falls back to http_<status> when a non-2xx body has no error field", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(500, {}))
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "http_500" })
  })

  it("treats a 200 response without personId as a failure (n8n masked downstream errors)", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, {}))
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "no_person_created" })
  })

  it("surfaces an n8n-provided error string when present without personId", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { error: "INVALID_PHONE_NUMBER" }))
    const result = await createWalkInLead(VALID_INPUT)
    expect(result).toEqual({ success: false, error: "INVALID_PHONE_NUMBER" })
  })
})
