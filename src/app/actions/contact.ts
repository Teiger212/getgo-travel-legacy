"use server"

import { verifyEmail } from "@emailcheck/email-validator-js"
import { headers } from "next/headers"
import { Resend } from "resend"
import { parseAttributionSnapshot } from "@/lib/analytics/attribution"
import { buildInquiryEmail, getInquiryRecipients, isSpamSubmission } from "@/lib/contact-inquiry"
import { checkRateLimit } from "@/lib/rate-limit"
import { contactSchema } from "@/lib/schemas/contact"
import { cancelNurtureByEmail } from "@/lib/shortlist/email-skip-check"
import { createCrmPerson } from "@/lib/twenty-crm"

const TRANSIENT_RETRY_STATUSES = new Set([408, 409, 425, 429, 500, 502, 503, 504])
const MAX_ATTEMPTS = 3

export type ContactSubmissionResult =
  | {
      success: true
      delivered: boolean
      ignoredAsSpam?: boolean
      qualifiedLead: boolean
    }
  | {
      success: false
      error: "Invalid form data" | "delivery_failed" | "invalid_email" | "rate_limited"
    }

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function sendInquiryWithResend(data: ReturnType<typeof contactSchema.parse>) {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    return { ok: false as const, reason: "missing_api_key" }
  }

  const resend = new Resend(apiKey)
  const { from, to } = getInquiryRecipients(process.env)
  const email = buildInquiryEmail(data)

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const { data: sent, error } = await resend.emails.send({
      from,
      to: [to],
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: data.email.trim(),
    })

    if (!error && sent) {
      return { ok: true as const }
    }

    const status = error?.statusCode
    const isTransient = typeof status === "number" && TRANSIENT_RETRY_STATUSES.has(status)
    if (attempt < MAX_ATTEMPTS - 1 && isTransient) {
      await sleep(250 * (attempt + 1))
      continue
    }

    console.error("[contact] resend delivery failed", {
      reason: error?.message?.slice(0, 300) ?? "unknown",
      status,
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

  // Rate limit: 3 submissions per IP per hour
  const h = await headers()
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const { allowed } = await checkRateLimit(`contact:${ip}`, { limit: 3, windowMs: 60 * 60 * 1000 })
  if (!allowed) {
    return { success: false as const, error: "rate_limited" } satisfies ContactSubmissionResult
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

  // Fire-and-forget: mirror the lead into Twenty CRM so ops sees it in the
  // pipeline alongside walk-ins and chat leads. Env-gated — no-ops when
  // TWENTY_CRM_URL / TWENTY_CRM_API_TOKEN are not set in the environment.
  const firstTouch = parseAttributionSnapshot(parsed.data.attributionFirstTouch)
  createCrmPerson({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    source: "website_form",
    interest: parsed.data.type,
    travelDates: parsed.data.travelDates,
    groupSize: parsed.data.groupSize,
    note: parsed.data.message,
    utmSource: firstTouch?.utmSource,
    utmMedium: firstTouch?.utmMedium,
    utmCampaign: firstTouch?.utmCampaign,
    landingPath: firstTouch?.landingPath,
    referrer: firstTouch?.referrer,
  }).catch(() => {
    // Non-blocking: CRM record creation is best-effort
  })

  // Fire-and-forget: a successful inquiry means the user is already in the
  // funnel, so any pending shortlist nurture Email 2 for this address is
  // redundant. Not awaited — we never want Sanity/Resend latency to hold up
  // the form response.
  cancelNurtureByEmail(parsed.data.email.trim(), "contact_form").catch((err: unknown) => {
    // Non-blocking: a stuck cancel doesn't fail the user's contact submission.
    // Log so nurture-pipeline errors surface — the inner function doesn't log
    // Sanity connectivity failures, so without this they would vanish.
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[contact] nurture cancel failed", { message: message.slice(0, 300) })
  })

  return {
    success: true as const,
    delivered: true,
    qualifiedLead: true,
  } satisfies ContactSubmissionResult
}
