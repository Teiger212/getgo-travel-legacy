import { z } from "zod"

export const CONTACT_CHANNELS = ["phone", "whatsapp", "zalo", "email", "messenger"] as const
export type ContactChannel = (typeof CONTACT_CHANNELS)[number]

const PHONE_FAMILY: ContactChannel[] = ["phone", "whatsapp", "zalo"]

export const walkInSchema = z
  .object({
    name: z.string().optional(),
    contactChannels: z.array(z.enum(CONTACT_CHANNELS)).min(1, "Pick at least one contact channel"),
    phone: z.string().optional(),
    email: z.string().email("Invalid email address").optional().or(z.literal("")),
    messengerHandle: z.string().optional(),
    interest: z.enum(["cruise", "tour", "both", "other"]),
    travelDates: z.string().optional(),
    pax: z.number().int().min(1).max(50).optional(),
    note: z.string().optional(),
    staffPassword: z.string().min(1, "Password required"),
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
