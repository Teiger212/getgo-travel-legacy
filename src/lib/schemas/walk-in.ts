import { z } from "zod"

export const walkInSchema = z.object({
  name: z.string().optional(),
  phone: z.string().min(1, "Phone or messaging contact required"),
  contactType: z.enum(["phone", "whatsapp", "zalo"]),
  interest: z.enum(["cruise", "tour", "both", "other"]),
  travelDates: z.string().optional(),
  pax: z.number().int().min(1).max(50).optional(),
  note: z.string().optional(),
  staffPassword: z.string().min(1, "Password required"),
})

export type WalkInFormData = z.infer<typeof walkInSchema>
