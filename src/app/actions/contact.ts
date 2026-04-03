"use server"

import { verifyEmail } from "@emailcheck/email-validator-js"
import { contactSchema } from "@/lib/schemas/contact"

// TODO: Replace with Zoho SMTP / nodemailer when email service is chosen
export async function sendContactEmail(data: unknown) {
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false as const, error: "Invalid form data" }
  }

  // Email verification: MX + disposable check, fail open
  try {
    const emailResult = await verifyEmail({
      emailAddress: parsed.data.email,
      verifyMx: true,
      checkDisposable: true,
      verifySmtp: false,
    })
    if (emailResult.validMx === false || emailResult.isDisposable) {
      return { success: false as const, error: "invalid_email" }
    }
  } catch {
    // DNS lookup failed or validator error — fail open, allow submission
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
