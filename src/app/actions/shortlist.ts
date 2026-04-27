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
import { buildShortlistNoteMarkdown, buildShortlistNoteTitle } from "@/lib/shortlist/note-markdown"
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
import {
  createShortlistNote,
  getOrCreatePersonForShortlist,
  updatePersonShortlistState,
} from "@/lib/twenty/person"
import { client } from "@/sanity/lib/client"

const TRANSIENT_RETRY_STATUSES = new Set([408, 409, 425, 429, 500, 502, 503, 504])
const MAX_ATTEMPTS = 3
const IDEMPOTENCY_WINDOW_MS = 24 * 60 * 60 * 1000

export type ShortlistEmailResult =
  | { success: true; delivered: boolean; ignoredAsSpam?: true; personId?: string }
  | {
      success: false
      error: string
      code?: "invalid_email" | "transient" | "persistent" | "empty_shortlist"
    }

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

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
  const parsed = shortlistEmailSchema.safeParse(raw)
  if (!parsed.success) {
    return { success: false, error: "invalid_input", code: "persistent" }
  }
  const input = parsed.data

  const h = await getHeaders()
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const { allowed } = await checkRateLimit(`shortlist:${ip}`, {
    limit: 3,
    windowMs: 60 * 60 * 1000,
  })
  if (!allowed) {
    return { success: false, error: "rate_limited", code: "persistent" }
  }

  if (isSpamSubmission({ website: input.website, submittedAt: input.submittedAt })) {
    return { success: true, delivered: false, ignoredAsSpam: true }
  }

  if (input.state.items.length === 0) {
    return { success: false, error: "empty_shortlist", code: "empty_shortlist" }
  }

  // Reject bad MX / disposable addresses; fail open on DNS errors.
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

  const slugs = input.state.items.map((i) => i.slug)
  const idempotencyKey = buildIdempotencyKey({
    email: input.email,
    slugs,
    locale: input.locale,
    kind: "email1",
  })

  // Idempotency: if the same shortlist for the same email was sent within 24h
  // and not subsequently cancelled (cancel paths null out the idem key), bail
  // early. Twenty is the source of truth for both the dedupe key and the
  // pending Resend message ID.
  let priorPersonId: string | null = null
  try {
    const { person } = await getOrCreatePersonForShortlist({
      email: input.email,
      // Form doesn't collect name; create with empty name. Walk-in or future
      // CRM updates fill it in. We never write name on the update path so an
      // existing Person's name is preserved untouched.
      firstName: "",
      lastName: "",
    })
    priorPersonId = person.id
    if (
      person.lastShortlistIdempotencyKey === idempotencyKey &&
      isWithinIdempotencyWindow(person)
    ) {
      return { success: true, delivered: true, personId: person.id }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[shortlist] twenty getOrCreate failed", {
      email: input.email,
      message: message.slice(0, 300),
    })
    return { success: false, error: "crm_unavailable", code: "transient" }
  }

  // Cancel any prior pending Email 2 for this address before scheduling a new
  // one — the shortlist has changed (different idempotency key), so the
  // previously scheduled Email 2 would be stale. Awaited so the cancel
  // settles before the replacement, avoiding a stacked-send race. Also clears
  // the prior idempotency key so this fresh send isn't blocked by it.
  try {
    await cancelNurtureByEmail(input.email, "list_updated")
  } catch (err) {
    // Best-effort — a cancel failure shouldn't block a new legitimate send.
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[shortlist] nurture cancel failed", {
      email: input.email,
      message: message.slice(0, 300),
    })
  }

  const items = await hydrateItems(
    input.state.items.map((i) => i.id),
    input.locale,
  )
  if (items.length === 0) {
    return { success: false, error: "no_products_found", code: "persistent" }
  }

  const productType = determineProductType(items)

  const locale = input.locale
  const unsubscribeUrl = getShortlistUnsubscribeUrl(priorPersonId)
  const trackUrl = (productSlug: string): string => {
    const item = items.find((i) => i.slug === productSlug)
    return buildShortlistTrackUrl(productSlug, item?.productType ?? "cruise", "email1", locale)
  }

  const email1 = await buildShortlistEmail1({
    locale,
    items,
    unsubscribeUrl,
    trackUrl,
  })
  const contactPath = locale === "en" ? "/contact" : `/${locale}/contact`
  const email2CtaUrl = `${BASE_URL}${contactPath}?utm_source=shortlist&utm_medium=email&utm_campaign=email2`
  const email2 = await buildShortlistEmail2({
    locale,
    unsubscribeUrl,
    ctaUrl: email2CtaUrl,
  })

  const recipients = getShortlistRecipients()
  const resend = new Resend(process.env.RESEND_API_KEY ?? "")
  const headers = {
    "List-Unsubscribe": `<${unsubscribeUrl}>, <mailto:${recipients.replyTo}?subject=unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  }

  // Email 1 with transient-status retry.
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
      personId: priorPersonId,
    })
    // Deliberately don't write idempotency state on failure — leaving it
    // unset lets the user retry without being silently dropped on replay.
    const status = lastError?.statusCode
    const code =
      typeof status === "number" && TRANSIENT_RETRY_STATUSES.has(status)
        ? "transient"
        : "persistent"
    return { success: false, error: `email1_failed:${status ?? "unknown"}`, code }
  }

  // Note + NoteTarget for the CRM audit trail. Created AFTER Email 1 confirms
  // so a persistent send failure doesn't leave an orphan "shortlist sent"
  // Note in Twenty when no email actually went out. Best-effort — Note write
  // failure must not surface as a user-facing failure since the email is
  // already in flight.
  try {
    await createShortlistNote({
      personId: priorPersonId,
      title: buildShortlistNoteTitle({
        date: new Date(),
        productType,
        itemCount: items.length,
      }),
      markdown: buildShortlistNoteMarkdown({
        email: input.email,
        locale: input.locale,
        idempotencyKey,
        items,
        productType,
        baseUrl: BASE_URL,
      }),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[shortlist] twenty note write failed", {
      personId: priorPersonId,
      message: message.slice(0, 300),
    })
  }

  // Email 2 is best-effort — a scheduling failure must not mark the whole
  // action failed, since Email 1 (the primary deliverable) is already sent.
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
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[shortlist] email2 schedule failed", {
      personId: priorPersonId,
      message: message.slice(0, 300),
    })
  }

  // Persist the idempotency state. lastShortlistAt is the dedupe-window
  // anchor (compared against now-24h on the next send). pendingResendEmail2Id
  // is what cancelNurtureByEmail / unsubscribe will read to abort Email 2.
  try {
    await updatePersonShortlistState(priorPersonId, {
      pendingResendEmail2Id: email2Id,
      lastShortlistIdempotencyKey: idempotencyKey,
      lastShortlistAt: new Date().toISOString(),
    })
  } catch (err) {
    // Email 1 already shipped — log but don't surface as failure to the user.
    // Drift here means a re-submission within 24h won't dedupe (extra send),
    // not a missed send. Acceptable failure mode.
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[shortlist] twenty state update failed", {
      personId: priorPersonId,
      message: message.slice(0, 300),
    })
  }

  return { success: true, delivered: true, personId: priorPersonId }
}

function isWithinIdempotencyWindow(person: {
  lastShortlistIdempotencyKey: string | null
  lastShortlistAt: string | null
}): boolean {
  if (!person.lastShortlistIdempotencyKey || !person.lastShortlistAt) return false
  const t = Date.parse(person.lastShortlistAt)
  if (Number.isNaN(t)) return false
  return Date.now() - t < IDEMPOTENCY_WINDOW_MS
}
