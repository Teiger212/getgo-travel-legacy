import { randomUUID } from "node:crypto"

const TRANSIENT_RETRY_STATUSES = new Set([408, 409, 425, 429, 500, 502, 503, 504])
const MAX_ATTEMPTS = 3

export interface ChatwootSubmission {
  name: string
  email: string
  message: string
  phone?: string
  travelDates?: string
  groupSize?: string
  product?: string
  type?: string
  cabin?: string
  guests?: string
  checkin?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmTerm?: string
  utmContent?: string
  gclid?: string
  fbclid?: string
  landingPath?: string
  referrer?: string
}

export type ChatwootResult =
  | { ok: true; conversationId: number }
  | { ok: false; reason: "missing_config" | "delivery_failed" }

interface ChatwootConfig {
  baseUrl: string
  accountId: string
  inboxId: number
  token: string
}

type EnvLike = Record<string, string | undefined>

function readConfig(env: EnvLike): ChatwootConfig | null {
  const baseUrl = env.CHATWOOT_BASE_URL?.trim()
  const accountId = env.CHATWOOT_ACCOUNT_ID?.trim()
  const inboxIdRaw = env.CHATWOOT_CONTACT_FORM_INBOX_ID?.trim()
  const token = env.CHATWOOT_API_TOKEN?.trim()
  if (!baseUrl || !accountId || !inboxIdRaw || !token) {
    console.error("[chatwoot] missing config", {
      hasBaseUrl: !!baseUrl,
      hasAccountId: !!accountId,
      hasInboxId: !!inboxIdRaw,
      hasToken: !!token,
    })
    return null
  }
  const inboxId = Number(inboxIdRaw)
  if (!Number.isFinite(inboxId)) return null
  return { baseUrl: baseUrl.replace(/\/+$/, ""), accountId, inboxId, token }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function cwFetch(cfg: ChatwootConfig, path: string, init: RequestInit = {}) {
  return fetch(`${cfg.baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      api_access_token: cfg.token,
      ...(init.headers ?? {}),
    },
  })
}

async function cwFetchWithRetry(cfg: ChatwootConfig, path: string, init: RequestInit = {}) {
  let lastResponse: Response | null = null
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    let response: Response
    try {
      response = await cwFetch(cfg, path, init)
    } catch (err) {
      // Network-level failure: retry until we exhaust attempts.
      if (attempt < MAX_ATTEMPTS - 1) {
        await sleep(250 * (attempt + 1))
        continue
      }
      throw err
    }
    if (response.ok) return response
    lastResponse = response
    if (!TRANSIENT_RETRY_STATUSES.has(response.status) || attempt === MAX_ATTEMPTS - 1) {
      return response
    }
    await sleep(250 * (attempt + 1))
  }
  // Unreachable, but the type system wants it.
  return lastResponse as Response
}

interface ContactInbox {
  source_id?: string
  inbox?: { id?: number }
}

interface ChatwootContact {
  id: number
  contact_inboxes?: ContactInbox[]
}

async function findContactByEmail(
  cfg: ChatwootConfig,
  email: string,
): Promise<ChatwootContact | null> {
  // /contacts/search uses fuzzy matching and can miss email-only lookups.
  // /contacts/filter is the exact-match endpoint.
  const r = await cwFetch(cfg, `/api/v1/accounts/${cfg.accountId}/contacts/filter`, {
    method: "POST",
    body: JSON.stringify({
      payload: [{ attribute_key: "email", filter_operator: "equal_to", values: [email] }],
    }),
  })
  if (!r.ok) return null
  const j = (await r.json()) as { payload?: ChatwootContact[] }
  return j.payload?.[0] ?? null
}

function buildAdditionalAttributes(data: ChatwootSubmission): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const [k, v] of Object.entries({
    product: data.product,
    inquiry_type: data.type,
    cabin: data.cabin,
    guests: data.guests,
    checkin: data.checkin,
    travel_dates: data.travelDates,
    group_size: data.groupSize,
    utm_source: data.utmSource,
    utm_medium: data.utmMedium,
    utm_campaign: data.utmCampaign,
    utm_term: data.utmTerm,
    utm_content: data.utmContent,
    gclid: data.gclid,
    fbclid: data.fbclid,
    landing_path: data.landingPath,
    referrer: data.referrer,
  })) {
    if (v?.trim()) attrs[k] = v.trim()
  }
  return attrs
}

function buildMessageContent(data: ChatwootSubmission): string {
  const lines = [data.message.trim()]
  const supplemental: string[] = []
  if (data.phone?.trim()) supplemental.push(`Phone: ${data.phone.trim()}`)
  if (data.travelDates?.trim()) supplemental.push(`Travel dates: ${data.travelDates.trim()}`)
  if (data.groupSize?.trim()) supplemental.push(`Group size: ${data.groupSize.trim()}`)
  if (data.product?.trim()) supplemental.push(`Product: ${data.product.trim()}`)
  if (data.type?.trim()) supplemental.push(`Inquiry type: ${data.type.trim()}`)
  if (data.cabin?.trim()) supplemental.push(`Cabin: ${data.cabin.trim()}`)
  if (data.guests?.trim()) supplemental.push(`Guests: ${data.guests.trim()}`)
  if (data.checkin?.trim()) supplemental.push(`Check-in: ${data.checkin.trim()}`)
  if (supplemental.length > 0) {
    lines.push("", "---", ...supplemental)
  }
  return lines.join("\n")
}

export async function submitContactToChatwoot(
  data: ChatwootSubmission,
  env: EnvLike = process.env,
): Promise<ChatwootResult> {
  const cfg = readConfig(env)
  if (!cfg) return { ok: false, reason: "missing_config" }

  const email = data.email.trim().toLowerCase()
  const name = data.name.trim()
  const additionalAttributes = buildAdditionalAttributes(data)
  const phone = data.phone?.trim() || undefined

  let contactId: number
  let sourceId: string

  // Step 1: create or find the contact, then ensure it has a contact_inbox for inbox 3.
  const createRes = await cwFetchWithRetry(cfg, `/api/v1/accounts/${cfg.accountId}/contacts`, {
    method: "POST",
    body: JSON.stringify({
      inbox_id: cfg.inboxId,
      email,
      name,
      ...(phone ? { phone_number: phone } : {}),
      ...(Object.keys(additionalAttributes).length > 0
        ? { additional_attributes: additionalAttributes }
        : {}),
    }),
  })

  if (createRes.ok) {
    const j = (await createRes.json()) as {
      payload: { contact: { id: number }; contact_inbox: { source_id: string } }
    }
    contactId = j.payload.contact.id
    sourceId = j.payload.contact_inbox.source_id
  } else if (createRes.status === 422) {
    const existing = await findContactByEmail(cfg, email)
    if (!existing) {
      console.error("[chatwoot] contact create 422 but filter found nothing", email)
      return { ok: false, reason: "delivery_failed" }
    }
    contactId = existing.id
    const freshAttrs = buildAdditionalAttributes(data)
    if (Object.keys(freshAttrs).length > 0) {
      await cwFetchWithRetry(cfg, `/api/v1/accounts/${cfg.accountId}/contacts/${contactId}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...(phone ? { phone_number: phone } : {}),
          additional_attributes: freshAttrs,
        }),
      })
      // Best-effort: PATCH failure doesn't block conversation creation.
    }
    const ci = existing.contact_inboxes?.find((c) => c.inbox?.id === cfg.inboxId)
    if (ci?.source_id) {
      sourceId = ci.source_id
    } else {
      const newSource = randomUUID()
      const ciRes = await cwFetchWithRetry(
        cfg,
        `/api/v1/accounts/${cfg.accountId}/contacts/${contactId}/contactable_inboxes`,
        {
          method: "POST",
          body: JSON.stringify({ inbox_id: cfg.inboxId, source_id: newSource }),
        },
      )
      if (!ciRes.ok) {
        console.error(
          "[chatwoot] contact_inbox create failed",
          ciRes.status,
          (await ciRes.text()).slice(0, 300),
        )
        return { ok: false, reason: "delivery_failed" }
      }
      sourceId = newSource
    }
  } else {
    console.error(
      "[chatwoot] contact create failed",
      createRes.status,
      (await createRes.text()).slice(0, 300),
    )
    return { ok: false, reason: "delivery_failed" }
  }

  // Step 2: open a conversation on inbox 3 for that contact.
  const subject = `Contact form: ${name}`
  const convRes = await cwFetchWithRetry(cfg, `/api/v1/accounts/${cfg.accountId}/conversations`, {
    method: "POST",
    body: JSON.stringify({
      source_id: sourceId,
      inbox_id: cfg.inboxId,
      contact_id: contactId,
      status: "open",
      additional_attributes: { mail_subject: subject },
    }),
  })
  if (!convRes.ok) {
    console.error(
      "[chatwoot] conversation create failed",
      convRes.status,
      (await convRes.text()).slice(0, 300),
    )
    return { ok: false, reason: "delivery_failed" }
  }
  const conv = (await convRes.json()) as { id: number }
  const conversationId = conv.id

  // Step 3: post the visitor's message as incoming so agents see it.
  const msgRes = await cwFetchWithRetry(
    cfg,
    `/api/v1/accounts/${cfg.accountId}/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ content: buildMessageContent(data), message_type: "incoming" }),
    },
  )
  if (!msgRes.ok) {
    console.error(
      "[chatwoot] message post failed",
      msgRes.status,
      (await msgRes.text()).slice(0, 300),
    )
    return { ok: false, reason: "delivery_failed" }
  }

  return { ok: true, conversationId }
}
