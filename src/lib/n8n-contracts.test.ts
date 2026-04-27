import { describe, expect, it } from "vitest"
import { walkinWebhookPayloadSchema } from "@/lib/n8n-contracts"

// Direct schema tests — lock in the wire-contract behavior. The action's
// tests cover this indirectly; this file makes the contract first-class.

const VALID_PAYLOAD = {
  leadSource: "WALK_IN",
  actor: "alice@getgotravel.com.vn",
  firstName: "Alice",
  lastName: "Tran",
  contactChannels: ["phone"],
  phoneCountryCode: "+84",
  phoneNationalNumber: "528983439",
  interest: "CRUISE",
  travelDates: "2026-08-15",
  groupSize: 3,
  note: "asked about Heritage Line",
} as const

describe("walkinWebhookPayloadSchema", () => {
  describe("required fields", () => {
    it("accepts a minimal valid payload", () => {
      const result = walkinWebhookPayloadSchema.safeParse(VALID_PAYLOAD)
      expect(result.success).toBe(true)
    })

    it("requires leadSource (and only the WALK_IN literal)", () => {
      // CONTACT_FORM is a valid LEAD_SOURCE_VALUES member but not for THIS
      // webhook — the walk-in payload is locked to "WALK_IN" only.
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, leadSource: "CONTACT_FORM" })
          .success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, leadSource: undefined }).success,
      ).toBe(false)
    })

    it("requires actor (non-empty string)", () => {
      expect(walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, actor: "" }).success).toBe(
        false,
      )
    })

    it("requires firstName 2-30 chars", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, firstName: "A" }).success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, firstName: "A".repeat(31) })
          .success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, firstName: "Ab" }).success,
      ).toBe(true)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, firstName: "A".repeat(30) })
          .success,
      ).toBe(true)
    })

    it("requires contactChannels with at least one entry", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, contactChannels: [] }).success,
      ).toBe(false)
    })

    it("requires interest as one of the uppercase enum values", () => {
      // Lowercase form-shape value must be rejected — this is the wire shape.
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, interest: "cruise" }).success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, interest: "CRUISE" }).success,
      ).toBe(true)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, interest: "TOUR" }).success,
      ).toBe(true)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, interest: "BOTH" }).success,
      ).toBe(true)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, interest: "OTHER" }).success,
      ).toBe(true)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, interest: "WAT" }).success,
      ).toBe(false)
    })
  })

  describe("optional fields", () => {
    it("accepts undefined lastName", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, lastName: undefined }).success,
      ).toBe(true)
    })

    it("rejects lastName over 30 chars", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, lastName: "B".repeat(31) })
          .success,
      ).toBe(false)
    })

    it("accepts undefined phoneCountryCode + phoneNationalNumber together", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({
          ...VALID_PAYLOAD,
          phoneCountryCode: undefined,
          phoneNationalNumber: undefined,
        }).success,
      ).toBe(true)
    })

    it("accepts undefined email, messengerHandle, travelDates, groupSize, note", () => {
      const stripped = {
        ...VALID_PAYLOAD,
        email: undefined,
        messengerHandle: undefined,
        travelDates: undefined,
        groupSize: undefined,
        note: undefined,
      }
      expect(walkinWebhookPayloadSchema.safeParse(stripped).success).toBe(true)
    })
  })

  describe("phone parts regex", () => {
    it("accepts country codes 1-3 digits with leading +", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneCountryCode: "+1" }).success,
      ).toBe(true)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneCountryCode: "+44" }).success,
      ).toBe(true)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneCountryCode: "+972" })
          .success,
      ).toBe(true)
    })

    it("rejects country codes without + or with letters", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneCountryCode: "84" }).success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneCountryCode: "+8A" }).success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneCountryCode: "+1234" })
          .success,
      ).toBe(false)
    })

    it("requires national number 6-14 digits, no leading +, no letters", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneNationalNumber: "12345" })
          .success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({
          ...VALID_PAYLOAD,
          phoneNationalNumber: "1".repeat(15),
        }).success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({
          ...VALID_PAYLOAD,
          phoneNationalNumber: "+528983439",
        }).success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneNationalNumber: "528abc439" })
          .success,
      ).toBe(false)
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, phoneNationalNumber: "528983439" })
          .success,
      ).toBe(true)
    })
  })

  describe("type coercion guards", () => {
    it("rejects groupSize as a string (must be number)", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, groupSize: "3" }).success,
      ).toBe(false)
    })

    it("rejects groupSize 0 or negative", () => {
      expect(walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, groupSize: 0 }).success).toBe(
        false,
      )
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, groupSize: -1 }).success,
      ).toBe(false)
    })

    it("rejects groupSize over 50", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, groupSize: 51 }).success,
      ).toBe(false)
    })

    it("rejects email that isn't a valid email format", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, email: "not-an-email" }).success,
      ).toBe(false)
    })

    it("rejects email as empty string (use undefined for absent)", () => {
      expect(walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, email: "" }).success).toBe(
        false,
      )
    })

    it("rejects unknown contact channel values", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({
          ...VALID_PAYLOAD,
          contactChannels: ["telegram"],
        }).success,
      ).toBe(false)
    })
  })

  describe("string length caps", () => {
    it("rejects messengerHandle over 200 chars", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, messengerHandle: "x".repeat(201) })
          .success,
      ).toBe(false)
    })

    it("rejects travelDates over 120 chars", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, travelDates: "x".repeat(121) })
          .success,
      ).toBe(false)
    })

    it("rejects note over 2000 chars", () => {
      expect(
        walkinWebhookPayloadSchema.safeParse({ ...VALID_PAYLOAD, note: "x".repeat(2001) }).success,
      ).toBe(false)
    })
  })
})
