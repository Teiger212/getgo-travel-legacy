"use server"

import { verifyEmail } from "@emailcheck/email-validator-js"
import { buildInquiryEmail, getInquiryRecipients, isSpamSubmission } from "@/lib/contact-inquiry"
import { contactSchema } from "@/lib/schemas/contact"

const RESEND_API_URL = "https://api.resend.com/emails"
const TRANSIENT_RETRY_STATUSES = new Set([408, 409, 425, 429, 500, 502, 503, 504])

export type ContactSubmissionResult =
  | {
      success: true
      delivered: boolean
      ignoredAsSpam?: boolean
      qualifiedLead: boolean
    }
  | {
      success: false
      error: "Invalid form data" | "delivery_failed" | "invalid_email"
    }

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function sendInquiryWithResend(data: ReturnType<typeof contactSchema.parse>) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    return { ok: false as const, reason: "missing_api_key" }
  }

  const { from, to } = getInquiryRecipients(process.env)
  const email = buildInquiryEmail(data)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        html: email.html,
        reply_to: data.email.trim(),
        subject: email.subject,
        text: email.text,
        to: [to],
      }),
      cache: "no-store",
    })

    if (response.ok) {
      return { ok: true as const }
    }

    const errorText = await response.text()
    if (attempt < 2 && TRANSIENT_RETRY_STATUSES.has(response.status)) {
      await sleep(250 * (attempt + 1))
      continue
    }

    console.error("[contact] resend delivery failed", {
      reason: errorText.slice(0, 300),
      status: response.status,
    })

    return { ok: false as const, reason: "delivery_failed" }
  }

  return { ok: false as const, reason: "delivery_failed" }
}

export async function sendContactEmail(data: unknown) {
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false as const, error: "Invalid form data" } satisfies ContactSubmissionResult
  }

  if (isSpamSubmission(parsed.data)) {
    return {
      success: true as const,
      delivered: false,
      ignoredAsSpam: true,
      qualifiedLead: false,
    } satisfies ContactSubmissionResult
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
      return { success: false as const, error: "invalid_email" } satisfies ContactSubmissionResult
    }
  } catch {
    // DNS lookup failed or validator error — fail open, allow submission
  }

  const delivery = await sendInquiryWithResend(parsed.data)
  if (!delivery.ok) {
    return { success: false as const, error: "delivery_failed" } satisfies ContactSubmissionResult
  }

  return {
    success: true as const,
    delivered: true,
    qualifiedLead: true,
  } satisfies ContactSubmissionResult
}
