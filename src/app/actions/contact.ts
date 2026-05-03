"use server"

import { verifyEmail } from "@emailcheck/email-validator-js"
import { headers } from "next/headers"
import { parseAttributionSnapshot } from "@/lib/analytics/attribution"
import { submitContactToChatwoot } from "@/lib/chatwoot"
import { isSpamSubmission } from "@/lib/contact-inquiry"
import { normalizePhone } from "@/lib/phone"
import { checkRateLimit } from "@/lib/rate-limit"
import { contactSchema } from "@/lib/schemas/contact"
import { cancelNurtureByEmail } from "@/lib/shortlist/email-skip-check"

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

export async function sendContactEmail(data: unknown) {
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false as const, error: "Invalid form data" } satisfies ContactSubmissionResult
  }

  // Rate limit: 3 submissions per IP per hour.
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

  // Email verification: MX + disposable check, fail open on transient DNS failures.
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

  const firstTouch = parseAttributionSnapshot(parsed.data.attributionFirstTouch)
  const lastTouch = parseAttributionSnapshot(parsed.data.attributionLastTouch)
  const touch = lastTouch ?? firstTouch

  // Critical path: file the inquiry into Chatwoot. The contact_created webhook
  // hands off to n8n which creates/links the Twenty Person and routes agent
  // replies back to the visitor by email — so a Chatwoot failure here means
  // the lead drops on the floor.
  const delivery = await submitContactToChatwoot({
    name: parsed.data.name,
    email: parsed.data.email,
    message: parsed.data.message,
    phone: normalizePhone(parsed.data.phone),
    travelDates: parsed.data.travelDates,
    groupSize: parsed.data.groupSize,
    product: parsed.data.product,
    type: parsed.data.type,
    utmSource: touch?.utmSource,
    utmMedium: touch?.utmMedium,
    utmCampaign: touch?.utmCampaign,
    utmTerm: touch?.utmTerm,
    utmContent: touch?.utmContent,
    gclid: touch?.gclid,
    fbclid: touch?.fbclid,
    landingPath: touch?.landingPath,
    referrer: touch?.referrer,
  })
  if (!delivery.ok) {
    return { success: false as const, error: "delivery_failed" } satisfies ContactSubmissionResult
  }

  // Fire-and-forget: a successful inquiry means the user is already in the
  // funnel, so any pending shortlist nurture Email 2 for this address is
  // redundant. Not awaited — we never want Sanity latency to hold up the form.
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
