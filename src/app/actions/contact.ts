"use server"

import { contactSchema } from "@/lib/schemas/contact"

// TODO: Replace with Zoho SMTP / nodemailer when email service is chosen
export async function sendContactEmail(data: unknown) {
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false as const, error: "Invalid form data" }
  }

  // Stub: log submission and return success until email transport is configured
  console.info("[contact] Form submission:", {
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone || "—",
    product: parsed.data.product || "General inquiry",
  })

  return { success: true as const }
}
