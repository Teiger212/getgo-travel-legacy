import { z } from "zod"
import { isValidE164 } from "@/lib/phone"

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Invalid email address").max(200),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isValidE164(v), {
      message: "Use international format with country code",
    }),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  product: z.string().trim().optional(),
  type: z.string().trim().optional(),
  attributionFirstTouch: z.string().optional(),
  attributionLastTouch: z.string().optional(),
  website: z.string().optional(),
  submittedAt: z.number().int().nonnegative().optional(),
  travelDates: z.string().trim().max(120).optional(),
  groupSize: z.string().trim().max(60).optional(),
})

export type ContactFormData = z.infer<typeof contactSchema>
