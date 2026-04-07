import { describe, expect, it } from "vitest"
import { contactSchema } from "@/lib/schemas/contact"

describe("contactSchema", () => {
  it("accepts a valid submission", () => {
    const result = contactSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      message: "Hello, I would like to book a cruise.",
    })
    expect(result.success).toBe(true)
  })

  it("accepts optional phone, product, type, and attribution fields when present", () => {
    const result = contactSchema.safeParse({
      attributionFirstTouch:
        '{"capturedAt":"2026-04-05T12:00:00.000Z","landingPath":"/","locale":"en"}',
      attributionLastTouch:
        '{"capturedAt":"2026-04-05T12:05:00.000Z","landingPath":"/contact","locale":"en"}',
      name: "Jane Doe",
      email: "jane@example.com",
      message: "Hello, I would like to book a cruise.",
      phone: "+1 555 000 0000",
      product: "ha-long-bay-cruise",
      type: "inquiry",
    })
    expect(result.success).toBe(true)
  })

  it("accepts when optional fields are absent", () => {
    const result = contactSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      message: "Hello, I would like to book a cruise.",
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.phone).toBeUndefined()
      expect(result.data.product).toBeUndefined()
      expect(result.data.type).toBeUndefined()
      expect(result.data.attributionFirstTouch).toBeUndefined()
      expect(result.data.attributionLastTouch).toBeUndefined()
    }
  })

  it("fails when name is missing", () => {
    const result = contactSchema.safeParse({
      email: "jane@example.com",
      message: "Hello, I would like to book a cruise.",
    })
    expect(result.success).toBe(false)
  })

  it("fails when name is empty string", () => {
    const result = contactSchema.safeParse({
      name: "",
      email: "jane@example.com",
      message: "Hello, I would like to book a cruise.",
    })
    expect(result.success).toBe(false)
  })

  it("fails when email is invalid", () => {
    const result = contactSchema.safeParse({
      name: "Jane Doe",
      email: "not-an-email",
      message: "Hello, I would like to book a cruise.",
    })
    expect(result.success).toBe(false)
  })

  it("fails when email is missing", () => {
    const result = contactSchema.safeParse({
      name: "Jane Doe",
      message: "Hello, I would like to book a cruise.",
    })
    expect(result.success).toBe(false)
  })

  it("fails when message is under 20 characters", () => {
    const result = contactSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      message: "Short msg",
    })
    expect(result.success).toBe(false)
  })

  it("fails when message is exactly 19 characters", () => {
    const result = contactSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      message: "1234567890123456789", // 19 chars
    })
    expect(result.success).toBe(false)
  })

  it("passes when message is exactly 20 characters", () => {
    const result = contactSchema.safeParse({
      name: "Jane Doe",
      email: "jane@example.com",
      message: "12345678901234567890", // 20 chars
    })
    expect(result.success).toBe(true)
  })
})
