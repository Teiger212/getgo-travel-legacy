import { z } from "zod"

export const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  message: z.string().min(20, "Message must be at least 20 characters"),
  product: z.string().optional(),
  type: z.string().optional(),
})

export type ContactFormData = z.infer<typeof contactSchema>
