"use server"

import { verifyEmail } from "@emailcheck/email-validator-js"
import { auth } from "@/auth"
import { walkinWebhookPayloadSchema } from "@/lib/n8n-contracts"
import { normalizePhone, splitE164 } from "@/lib/phone"
import { walkInSchema } from "@/lib/schemas/walk-in"

const INTEREST_TO_TWENTY = {
  cruise: "CRUISE",
  tour: "TOUR",
  both: "BOTH",
  other: "OTHER",
} as const

export type WalkInResult = { success: true; personId?: string } | { success: false; error: string }

const WALKIN_TIMEOUT_MS = 7000

export async function createWalkInLead(data: unknown): Promise<WalkInResult> {
  // Preview deploys: server action does not exist. Defense in depth — the
  // layout already 404s, but server actions can be invoked via direct POST.
  if (process.env.VERCEL_ENV === "preview") {
    return { success: false, error: "unauthorized" }
  }

  const parsed = walkInSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: "Invalid form data" }
  }

  const session = await auth()
  const enforceAuth = process.env.VERCEL_ENV === "production"
  if (enforceAuth && !session?.user?.email) {
    return { success: false, error: "unauthorized" }
  }
  const actor = session?.user?.email ?? "local-dev@unknown"

  const {
    firstName,
    lastName,
    contactChannels,
    email,
    messengerHandle,
    interest,
    travelDates,
    pax,
    note,
  } = parsed.data
  const phone = normalizePhone(parsed.data.phone)
  // Split into country code + national number so Twenty's primaryPhoneCountryCode
  // and primaryPhoneNumber both populate. Sending only the composed E.164 string
  // forced n8n to re-parse it and previously dropped the country code on the floor.
  const phoneParts = phone ? splitE164(phone) : null
  const phoneCountryCode = phoneParts ? `+${phoneParts.country.dial}` : undefined
  const phoneNationalNumber = phoneParts?.local || undefined

  // Email verification: MX + disposable check (same lib as the public
  // contact form), fail-open on transient DNS failures so a hiccup at the
  // resolver doesn't block a real walk-in.
  if (email) {
    try {
      const result = await verifyEmail({
        emailAddress: email,
        verifyMx: true,
        checkDisposable: true,
        verifySmtp: false,
      })
      if (result.validMx === false || result.isDisposable) {
        return { success: false, error: "invalid_email" }
      }
    } catch {
      // DNS lookup or validator error — fail open, allow submission
    }
  }

  const webhookUrl = process.env.N8N_WALKIN_WEBHOOK_URL?.trim()
  const webhookSecret = process.env.N8N_WALKIN_SECRET?.trim()
  if (!webhookUrl || !webhookSecret) {
    console.error("[walk-in] missing N8N_WALKIN_WEBHOOK_URL or N8N_WALKIN_SECRET")
    return { success: false, error: "crm_not_configured" }
  }

  // Wire shape is the source-of-truth zod contract in `@/lib/n8n-contracts`.
  // safeParse here is defense in depth — `satisfies` already gives compile-time
  // alignment, but a runtime check catches bugs that escape the type system
  // (any-typed inputs, refactor regressions, etc.) before they hit n8n.
  const payload = walkinWebhookPayloadSchema.safeParse({
    leadSource: "WALK_IN",
    actor,
    firstName,
    lastName,
    contactChannels,
    phoneCountryCode,
    phoneNationalNumber,
    email: email || undefined,
    messengerHandle,
    interest: INTEREST_TO_TWENTY[interest],
    travelDates,
    groupSize: pax,
    note,
  })
  if (!payload.success) {
    console.error("[walk-in] payload validation failed", {
      issues: payload.error.issues.map((i) => ({ path: i.path, message: i.message })),
    })
    return { success: false, error: "internal_payload_error" }
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), WALKIN_TIMEOUT_MS)

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Walkin-Secret": webhookSecret,
      },
      body: JSON.stringify(payload.data),
      signal: controller.signal,
    })

    if (!response.ok) {
      const text = await response.text().catch(() => "")
      console.error("[walk-in] webhook rejected", {
        status: response.status,
        body: text.slice(0, 300),
      })
      // Try to lift the error code out of the body — n8n's contract returns
      // { error, errorDetail } on 4xx (e.g. 422 INVALID_PHONE_NUMBER, 401
      // unauthorized). Fall back to http_<status> for opaque failures.
      let parsed: { error?: string } = {}
      try {
        parsed = JSON.parse(text) as { error?: string }
      } catch {
        // body wasn't JSON — leave parsed empty
      }
      return { success: false, error: parsed.error ?? `http_${response.status}` }
    }

    const json = (await response.json().catch(() => ({}))) as {
      personId?: string
      error?: string
    }
    // n8n returns 200 OK as soon as the webhook fires, even if a downstream
    // node (e.g. Twenty's createPerson) errored. Treat the response as
    // success only when it actually echoes back a Twenty personId; anything
    // else means the lead never landed in the CRM.
    if (!json.personId) {
      console.error("[walk-in] webhook 200 but no personId", { error: json.error })
      return { success: false, error: json.error ?? "no_person_created" }
    }
    return { success: true, personId: json.personId }
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[walk-in] webhook error", { message: message.slice(0, 300) })
    return { success: false, error: message }
  } finally {
    clearTimeout(timeout)
  }
}
