"use server"

import { verifyEmail } from "@emailcheck/email-validator-js"
import { headers as getHeaders } from "next/headers"
import { groq } from "next-sanity"
import { Resend } from "resend"
import { BASE_URL } from "@/lib/constants"
import { isSpamSubmission } from "@/lib/contact-inquiry"
import { checkRateLimit } from "@/lib/rate-limit"
import { type ShortlistEmailInput, shortlistEmailSchema } from "@/lib/schemas/shortlist"
import { cancelNurtureByEmail } from "@/lib/shortlist/email-skip-check"
import {
  buildIdempotencyKey,
  buildShortlistEmail1,
  buildShortlistEmail2,
  buildShortlistTrackUrl,
  determineProductType,
  getShortlistRecipients,
  getShortlistUnsubscribeUrl,
  type ShortlistEmailItem,
  type ShortlistLocale,
} from "@/lib/shortlist-email"
import { client, sanityWriteClient } from "@/sanity/lib/client"

const TRANSIENT_RETRY_STATUSES = new Set([408, 409, 425, 429, 500, 502, 503, 504])
const MAX_ATTEMPTS = 3
const EMAIL2_DELAY_MS = 48 * 60 * 60 * 1000

export type ShortlistEmailResult =
  | { success: true; delivered: boolean; ignoredAsSpam?: true; jobId?: string }
  | {
      success: false
      error: string
      code?: "invalid_email" | "transient" | "persistent" | "empty_shortlist"
    }

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// 24h window on the idempotency lookup; matches the nurture cancellation window.
// Exclude terminal statuses so a user who cancelled a prior send (list_updated,
// click, unsubscribe, manual) or who hit a persistent failure (failed_email1)
// can retry with the same payload and get a fresh send instead of a silent
// "already sent" short-circuit on a dead job.
const IDEMPOTENCY_QUERY = groq`*[_type=="nurtureJob" && idempotencyKey==$key && !(status in ["cancelled","sent","failed_email1","skipped"]) && dateTime(createdAt) > dateTime(now()) - 60*60*24][0]{ _id }`

// Coalesce translation name → parent name; fallback the region label from
// cruise (cruiseArea) or tour (regionId) shapes in one pass.
const HYDRATE_QUERY = groq`*[_id in $ids]{
  "id": _id,
  "slug": slug.current,
  "productType": _type,
  "name": coalesce(
    *[_type=="cruiseTranslation" && cruise._ref==^._id && language==$lang][0].name,
    *[_type=="tourTranslation" && tour._ref==^._id && language==$lang][0].name,
    name
  ),
  price,
  "durationLabel": coalesce(durationLabel, string(durationDays)),
  rating,
  "regionLabel": coalesce(cruiseArea, regionId),
  "imageUrl": mainImage.asset->url,
  highlights
}`

async function findIdempotentJob(key: string): Promise<{ _id: string } | null> {
  if (!client) return null
  return client.fetch<{ _id: string } | null>(IDEMPOTENCY_QUERY, { key })
}

async function hydrateItems(ids: string[], locale: ShortlistLocale): Promise<ShortlistEmailItem[]> {
  if (!client || ids.length === 0) return []
  const rows = await client.fetch<
    Array<{
      id: string
      slug: string
      productType: string
      name: string
      price?: number
      durationLabel?: string
      rating?: number
      regionLabel?: string
      imageUrl?: string
      highlights?: string[]
    }>
  >(HYDRATE_QUERY, { ids, lang: locale })
  return rows
    .filter((r) => r.productType === "cruise" || r.productType === "tour")
    .map((r) => ({ ...r, productType: r.productType as "cruise" | "tour" }))
}

export async function sendShortlistEmailAction(
  raw: ShortlistEmailInput,
): Promise<ShortlistEmailResult> {
  // 1. Validate input shape
  const parsed = shortlistEmailSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, error: "invalid_input", code: "persistent" }
  }
  const input = parsed.data

  // 2. Rate limit: 3 submissions per IP per hour
  const h = await getHeaders()
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const { allowed } = await checkRateLimit(`shortlist:${ip}`, {
    limit: 3,
    windowMs: 60 * 60 * 1000,
  })
  if (!allowed) {
    return { success: false, error: "rate_limited", code: "persistent" }
  }

  // 3. Honeypot + timing spam check (reuses contact form's rules)
  if (isSpamSubmission({ website: input.website, submittedAt: input.submittedAt })) {
    return { success: true, delivered: false, ignoredAsSpam: true }
  }

  if (input.state.items.length === 0) {
    return { success: false, error: "empty_shortlist", code: "empty_shortlist" }
  }

  // 3. Email validation — reject bad MX/disposable, fail open on DNS errors
  try {
    const verdict = await verifyEmail({
      emailAddress: input.email,
      verifyMx: true,
      checkDisposable: true,
      verifySmtp: false,
    })
    if (verdict.validMx === false || verdict.isDisposable) {
      return { success: false, error: "invalid_email", code: "invalid_email" }
    }
  } catch {
    // DNS / validator failure — fall through
  }

  // 4. Idempotency replay
  const slugs = input.state.items.map((i) => i.slug)
  const idempotencyKey = buildIdempotencyKey({
    email: input.email,
    slugs,
    locale: input.locale,
    kind: "email1",
  })
  const existing = await findIdempotentJob(idempotencyKey)
  if (existing) {
    return { success: true, delivered: true, jobId: existing._id }
  }

  // 4a. Cancel any prior active nurture for this email — the user has changed
  // their shortlist (different idempotency key), so previously scheduled
  // Email 2s would be stale if left in place. Awaited so the cancel settles
  // before we schedule the replacement, avoiding a stacked-send race.
  try {
    await cancelNurtureByEmail(input.email, "list_updated")
  } catch (err) {
    // Best-effort — a cancel failure shouldn't block a new legitimate send.
    // Log so a stuck Sanity connection doesn't silently leave stacked nurtures.
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[shortlist] nurture cancel failed", {
      email: input.email,
      message: message.slice(0, 300),
    })
  }

  // 5. Hydrate product data for the template
  const items = await hydrateItems(
    input.state.items.map((i) => i.id),
    input.locale,
  )
  if (items.length === 0) {
    return { success: false, error: "no_products_found", code: "persistent" }
  }

  // 6. Persist the pending nurtureJob (audit trail + idempotency anchor)
  if (!sanityWriteClient) {
    return { success: false, error: "not_configured", code: "persistent" }
  }
  const createdAt = new Date().toISOString()
  const job = await sanityWriteClient.create({
    _type: "nurtureJob",
    email: input.email.trim().toLowerCase(),
    productType: determineProductType(items),
    productIds: items.map((i) => i.id),
    productSlugs: items.map((i) => i.slug),
    locale: input.locale,
    itemCount: items.length,
    status: "pending",
    idempotencyKey,
    createdAt,
  })

  const locale = input.locale
  const unsubscribeUrl = getShortlistUnsubscribeUrl(job._id)
  const trackUrl = (productSlug: string): string => {
    const item = items.find((i) => i.slug === productSlug)
    return buildShortlistTrackUrl(productSlug, item?.productType ?? "cruise", "email1", locale)
  }

  const email1 = await buildShortlistEmail1({
    locale,
    items,
    jobId: job._id,
    unsubscribeUrl,
    trackUrl,
  })
  const contactPath = locale === "en" ? "/contact" : `/${locale}/contact`
  const email2CtaUrl = `${BASE_URL}${contactPath}?utm_source=shortlist&utm_medium=email&utm_campaign=email2`
  const email2 = await buildShortlistEmail2({
    locale,
    jobId: job._id,
    unsubscribeUrl,
    ctaUrl: email2CtaUrl,
  })

  const recipients = getShortlistRecipients()
  const resend = new Resend(process.env.RESEND_API_KEY ?? "")
  const headers = {
    "List-Unsubscribe": `<${unsubscribeUrl}>, <mailto:${recipients.replyTo}?subject=unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  }

  // 7. Send Email 1 with transient-status retry
  let email1Id: string | null = null
  let lastError: { statusCode?: number; message?: string } | null = null
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const { data, error } = await resend.emails.send({
      from: recipients.from,
      to: input.email,
      replyTo: recipients.replyTo,
      subject: email1.subject,
      react: email1.react,
      text: email1.text,
      headers,
    })
    if (!error && data?.id) {
      email1Id = data.id
      break
    }
    lastError = (error ?? null) as { statusCode?: number; message?: string } | null
    const status = lastError?.statusCode
    const isTransient = typeof status === "number" && TRANSIENT_RETRY_STATUSES.has(status)
    if (!isTransient) break
    if (attempt < MAX_ATTEMPTS - 1) await sleep(250 * (attempt + 1))
  }

  if (!email1Id) {
    console.error("[shortlist] email1 send failed", {
      statusCode: lastError?.statusCode,
      message: lastError?.message,
      from: recipients.from,
      to: input.email,
      jobId: job._id,
    })
    await sanityWriteClient
      .patch(job._id)
      .set({
        status: "failed_email1",
        cancelledAt: new Date().toISOString(),
        cancelReason: `email1_failed:${lastError?.statusCode ?? "unknown"}`,
      })
      .commit()
    const status = lastError?.statusCode
    const code =
      typeof status === "number" && TRANSIENT_RETRY_STATUSES.has(status)
        ? "transient"
        : "persistent"
    return { success: false, error: `email1_failed:${status ?? "unknown"}`, code }
  }

  // 8. Schedule Email 2 48h out — best-effort; Email 1 is the primary deliverable
  let email2Id: string | null = null
  try {
    const { data } = await resend.emails.send({
      from: recipients.from,
      to: input.email,
      replyTo: recipients.replyTo,
      subject: email2.subject,
      react: email2.react,
      text: email2.text,
      headers,
      scheduledAt: "in 48 hours",
    })
    email2Id = data?.id ?? null
  } catch (err) {
    // Partial success — Email 1 is already in flight. Log so nurture-pipeline
    // breakage surfaces; without this the Email 2 deliverable can silently
    // disappear for every user while the primary send keeps succeeding.
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[shortlist] email2 schedule failed", {
      jobId: job._id,
      message: message.slice(0, 300),
    })
  }

  await sanityWriteClient
    .patch(job._id)
    .set({
      status: email2Id ? "scheduled" : "scheduled_partial",
      resendEmail1Id: email1Id,
      resendEmail2Id: email2Id,
      scheduledAt: new Date(Date.now() + EMAIL2_DELAY_MS).toISOString(),
    })
    .commit()

  return { success: true, delivered: true, jobId: job._id }
}
