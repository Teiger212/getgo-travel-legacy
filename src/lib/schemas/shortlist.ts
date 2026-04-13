import { z } from "zod"

export const shortlistItemSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  productType: z.enum(["cruise", "tour"]),
  savedAt: z.number().int().positive(),
})

export const shortlistStateSchema = z.object({
  items: z.array(shortlistItemSchema).max(50),
  locale: z.enum(["en", "vi", "zh", "ko", "ja"]),
  version: z.literal(1),
})

export const shortlistEmailSchema = z.object({
  email: z.string().email().max(254),
  consent: z.literal(true),
  locale: z.enum(["en", "vi", "zh", "ko", "ja"]),
  state: shortlistStateSchema,
  website: z.string().optional(), // honeypot
  submittedAt: z.number().int().nonnegative().optional(),
})

export type ShortlistEmailInput = z.infer<typeof shortlistEmailSchema>
