import { type NextRequest, NextResponse } from "next/server"
import { cancelNurture } from "@/lib/shortlist/email-skip-check"

// GET /api/shortlist/click?jobId=<id>&to=/cruises/<slug>&utm_*=...
//
// Click tracker for Email 1. Cancels the scheduled Email 2 for the given
// jobId (fire-and-forget so the redirect isn't blocked), preserves any utm_*
// params the inbox kept, and 302s to the in-site target `to`. Only in-site
// paths are honored — any external `to` falls back to `/` (open-redirect
// defense, threat T-27-12).

function safeRedirectTarget(raw: string | null): string {
  if (!raw) return "/"
  // Must start with a single slash — reject protocol-relative (`//evil.com`)
  // and absolute URLs (`https://evil.com`) outright.
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/"
  return raw
}

export async function GET(req: NextRequest) {
  const jobId = req.nextUrl.searchParams.get("jobId")
  const target = safeRedirectTarget(req.nextUrl.searchParams.get("to"))

  const url = new URL(target, req.nextUrl.origin)
  // Carry forward any utm_* params the mail client preserved so the landing
  // page analytics still attribute the click correctly.
  for (const [k, v] of req.nextUrl.searchParams) {
    if (k.startsWith("utm_") && !url.searchParams.has(k)) {
      url.searchParams.set(k, v)
    }
  }

  if (jobId) {
    // Fire-and-forget: do not block the redirect on Sanity/Resend latency.
    cancelNurture(jobId, "click").catch(() => {
      // Errors are non-fatal — Resend may already have sent Email 2, or the
      // job may be unknown. Either way, the user still lands on their page.
    })
  }

  return NextResponse.redirect(url, { status: 302 })
}
