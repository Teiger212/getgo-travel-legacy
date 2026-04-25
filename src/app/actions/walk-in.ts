"use server"

import { walkInSchema } from "@/lib/schemas/walk-in"

export type WalkInResult = { success: true; personId?: string } | { success: false; error: string }

const WALKIN_TIMEOUT_MS = 7000

export async function createWalkInLead(data: unknown): Promise<WalkInResult> {
  const parsed = walkInSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false, error: "Invalid form data" }
  }

  const {
    staffPassword,
    name,
    contactChannels,
    phone,
    email,
    messengerHandle,
    interest,
    travelDates,
    pax,
    note,
  } = parsed.data

  const expectedPassword = process.env.STAFF_AUTH_PASSWORD?.trim()
  if (!expectedPassword || staffPassword !== expectedPassword) {
    return { success: false, error: "unauthorized" }
  }

  const webhookUrl = process.env.N8N_WALKIN_WEBHOOK_URL?.trim()
  const webhookSecret = process.env.N8N_WALKIN_SECRET?.trim()
  if (!webhookUrl || !webhookSecret) {
    console.error("[walk-in] missing N8N_WALKIN_WEBHOOK_URL or N8N_WALKIN_SECRET")
    return { success: false, error: "crm_not_configured" }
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
      body: JSON.stringify({
        source: "walk_in",
        name,
        contactChannels,
        phone,
        email,
        messengerHandle,
        interest,
        travelDates,
        groupSize: pax != null ? String(pax) : undefined,
        note,
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const text = await response.text().catch(() => "")
      console.error("[walk-in] webhook rejected", {
        status: response.status,
        body: text.slice(0, 300),
      })
      return { success: false, error: `http_${response.status}` }
    }

    const json = (await response.json().catch(() => ({}))) as { personId?: string }
    return { success: true, personId: json.personId }
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[walk-in] webhook error", { message: message.slice(0, 300) })
    return { success: false, error: message }
  } finally {
    clearTimeout(timeout)
  }
}
