import { groq } from "next-sanity"
import { Resend } from "resend"
import { client, sanityWriteClient } from "@/sanity/lib/client"

export type CancelReason =
  | "click"
  | "contact_form"
  | "revisit"
  | "unsubscribe"
  | "manual"
  | "list_updated"

type NurtureJobProbe = {
  _id: string
  status?: string
  resendEmail2Id?: string
}

const JOB_PROBE_QUERY = groq`*[_type=="nurtureJob" && _id==$id][0]{ _id, status, resendEmail2Id }`

const ACTIVE_JOBS_BY_EMAIL_QUERY = groq`*[_type=="nurtureJob" && email==$email && !(status in ["cancelled","sent","failed_email1","skipped"])]{ _id }`

/**
 * Cancel a single pending nurtureJob. Cancels the scheduled Email 2 in Resend
 * (best-effort — Resend may have already sent it) and flips the Sanity status
 * to `cancelled` with an audit trail. No-op on already-terminal jobs.
 */
export async function cancelNurture(
  jobId: string,
  reason: CancelReason,
): Promise<{ cancelled: boolean; reason?: string }> {
  if (!client || !sanityWriteClient) {
    return { cancelled: false, reason: "not_configured" }
  }
  const job = await client.fetch<NurtureJobProbe | null>(JOB_PROBE_QUERY, { id: jobId })
  if (!job) return { cancelled: false, reason: "not_found" }
  if (job.status === "cancelled" || job.status === "sent") {
    return { cancelled: false, reason: "already_terminal" }
  }

  if (job.resendEmail2Id) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY ?? "")
      await resend.emails.cancel(job.resendEmail2Id)
    } catch (err) {
      // Resend may already have sent or job ID may be gone — still patch Sanity
      // so local state doesn't drift. Log unexpected errors so they surface
      // rather than hiding genuine API failures behind the "best-effort" banner.
      const message = err instanceof Error ? err.message : "unknown"
      console.error("[nurture] resend cancel failed", {
        jobId,
        resendId: job.resendEmail2Id,
        message: message.slice(0, 300),
      })
    }
  }

  await sanityWriteClient
    .patch(jobId)
    .set({
      status: "cancelled",
      cancelReason: reason,
      cancelledAt: new Date().toISOString(),
    })
    .commit()

  return { cancelled: true }
}

/**
 * Cancel every non-terminal nurtureJob for the given email address. Used when a
 * user re-engages (click / contact-form / list-update / unsubscribe) so they
 * never receive a stale Email 2 after a more recent action.
 */
export async function cancelNurtureByEmail(
  email: string,
  reason: CancelReason,
): Promise<{ cancelled: number }> {
  if (!client) return { cancelled: 0 }
  const normalized = email.trim().toLowerCase()
  const jobs = await client.fetch<{ _id: string }[]>(ACTIVE_JOBS_BY_EMAIL_QUERY, {
    email: normalized,
  })
  let count = 0
  for (const j of jobs) {
    const r = await cancelNurture(j._id, reason)
    if (r.cancelled) count += 1
  }
  return { cancelled: count }
}
