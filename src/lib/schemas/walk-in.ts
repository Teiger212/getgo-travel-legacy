import { z } from "zod"

export const CONTACT_CHANNELS = ["phone", "whatsapp", "zalo", "email", "messenger"] as const
export type ContactChannel = (typeof CONTACT_CHANNELS)[number]

const PHONE_FAMILY: ContactChannel[] = ["phone", "whatsapp", "zalo"]

// E.164: leading "+", country code starts 1-9, then 6-14 more digits.
// Tolerates whitespace/dashes/parens at validation time; the action strips
// them before sending to n8n / Twenty.
const E164_REGEX = /^\+[1-9]\d{6,14}$/

export function normalizePhone(value: string | undefined): string | undefined {
  const cleaned = value?.replace(/[\s\-()]/g, "")
  return cleaned?.length ? cleaned : undefined
}

export const walkInSchema = z
  .object({
    name: z.string().optional(),
    contactChannels: z.array(z.enum(CONTACT_CHANNELS)).min(1, "Pick at least one contact channel"),
    phone: z
      .string()
      .optional()
      .refine((v) => !v || E164_REGEX.test(normalizePhone(v) ?? ""), {
        message: "Use international format with country code",
      }),
    email: z.string().email("Invalid email address").optional().or(z.literal("")),
    messengerHandle: z.string().optional(),
    interest: z.enum(["cruise", "tour", "both", "other"]),
    travelDates: z.string().optional(),
    pax: z.number().int().min(1).max(50).optional(),
    note: z.string().optional(),
  })
  .refine(
    (d) => {
      const needsPhone = d.contactChannels.some((c) => PHONE_FAMILY.includes(c))
      if (needsPhone && !d.phone?.trim()) return false
      if (d.contactChannels.includes("email") && !d.email?.trim()) return false
      if (d.contactChannels.includes("messenger") && !d.messengerHandle?.trim()) return false
      return true
    },
    { message: "Provide an identifier for each selected channel", path: ["contactChannels"] },
  )

export type WalkInFormData = z.infer<typeof walkInSchema>
