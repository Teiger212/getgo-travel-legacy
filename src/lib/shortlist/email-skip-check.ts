import { Resend } from "resend"
import {
  clearPersonShortlistCancellation,
  findPersonByEmail,
  findPersonById,
} from "@/lib/twenty/person"

export type CancelReason =
  | "click"
  | "contact_form"
  | "revisit"
  | "unsubscribe"
  | "manual"
  | "list_updated"

/**
 * Cancel the scheduled Email 2 attached to a Twenty Person. Cancels in Resend
 * (best-effort — Resend may have already sent it) and clears
 * pendingResendEmail2Id so a re-subscribe can re-schedule cleanly. No-op when
 * the Person doesn't exist or has nothing pending.
 */
export async function cancelNurtureByPersonId(
  personId: string,
  reason: CancelReason,
): Promise<{ cancelled: boolean; reason?: string }> {
  let person: Awaited<ReturnType<typeof findPersonById>> = null
  try {
    person = await findPersonById(personId)
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[nurture] twenty findPersonById failed", {
      personId,
      message: message.slice(0, 300),
    })
    return { cancelled: false, reason: "lookup_failed" }
  }
  if (!person) return { cancelled: false, reason: "not_found" }
  if (!person.pendingResendEmail2Id) {
    return { cancelled: false, reason: "nothing_pending" }
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY ?? "")
    await resend.emails.cancel(person.pendingResendEmail2Id)
  } catch (err) {
    // Resend may have already sent the message or the ID may be gone — still
    // clear the Twenty field so local state doesn't drift. Log unexpected
    // errors so they surface rather than hiding genuine API failures behind
    // the "best-effort" banner.
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[nurture] resend cancel failed", {
      personId,
      resendId: person.pendingResendEmail2Id,
      reason,
      message: message.slice(0, 300),
    })
  }

  try {
    await clearPersonShortlistCancellation(personId)
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[nurture] twenty clear pending failed", {
      personId,
      message: message.slice(0, 300),
    })
    return { cancelled: false, reason: "clear_failed" }
  }

  return { cancelled: true }
}

/**
 * Cancel a pending Email 2 for the Person matching `email`. Used when a user
 * re-engages (click / contact-form / list-update / unsubscribe) so they never
 * receive a stale Email 2 after a more recent action.
 */
export async function cancelNurtureByEmail(
  email: string,
  reason: CancelReason,
): Promise<{ cancelled: number }> {
  const normalized = email.trim().toLowerCase()
  let person: Awaited<ReturnType<typeof findPersonByEmail>> = null
  try {
    person = await findPersonByEmail(normalized)
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown"
    console.error("[nurture] twenty findPersonByEmail failed", {
      email: normalized,
      message: message.slice(0, 300),
    })
    return { cancelled: 0 }
  }
  if (!person || !person.pendingResendEmail2Id) return { cancelled: 0 }

  const result = await cancelNurtureByPersonId(person.id, reason)
  return { cancelled: result.cancelled ? 1 : 0 }
}
