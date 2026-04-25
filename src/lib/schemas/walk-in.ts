import { z } from "zod"
import { isValidE164 } from "@/lib/phone"

export const CONTACT_CHANNELS = ["phone", "whatsapp", "zalo", "email", "messenger"] as const
export type ContactChannel = (typeof CONTACT_CHANNELS)[number]

const PHONE_FAMILY: ContactChannel[] = ["phone", "whatsapp", "zalo"]

// `.trim()` is applied to every string field — staff often paste content
// with stray whitespace and CRMs treat "  Eyal " and "Eyal" as different.
export const walkInSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, "First name must be at least 2 characters")
      .max(30, "First name must be 30 characters or fewer"),
    lastName: z.string().trim().max(30, "Last name must be 30 characters or fewer").optional(),
    contactChannels: z.array(z.enum(CONTACT_CHANNELS)).min(1, "Pick at least one contact channel"),
    phone: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || isValidE164(v), {
        message: "Use international format with country code",
      }),
    email: z.string().trim().email("Invalid email address").optional().or(z.literal("")),
    messengerHandle: z.string().trim().max(200).optional(),
    interest: z.enum(["cruise", "tour", "both", "other"]),
    travelDates: z.string().trim().max(120).optional(),
    pax: z.number().int().min(1).max(50).optional(),
    note: z.string().trim().max(2000).optional(),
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
