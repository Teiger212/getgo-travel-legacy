import { z } from "zod"

export const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters"),
  product: z.string().optional(),
  type: z.string().optional(),
  attributionFirstTouch: z.string().optional(),
  attributionLastTouch: z.string().optional(),
  website: z.string().optional(),
  submittedAt: z.number().int().nonnegative().optional(),
  travelDates: z.string().optional(),
  groupSize: z.string().optional(),
})

export type ContactFormData = z.infer<typeof contactSchema>
