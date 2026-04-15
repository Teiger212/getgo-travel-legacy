import { type NextRequest, NextResponse } from "next/server"

// GET /api/shortlist/click?jobId=<id>&to=/cruises/<slug>&utm_*=...
//
// Click tracker for Email 1. Preserves any utm_* params the inbox kept and
// 302s to the in-site target `to`. Only in-site paths are honored — any
// external `to` falls back to `/` (open-redirect defense, threat T-27-12).
//
// A click is NOT a commitment signal for a 14-60 day travel research cycle,
// so Email 2 ("still deciding?") stays scheduled. Cancellation now fires only
// on explicit intent: contact-form submit, unsubscribe, or shortlist update.

function safeRedirectTarget(raw: string | null): string {
  if (!raw) return "/"
  // Must start with a single slash — reject protocol-relative (`//evil.com`)
  // and absolute URLs (`https://evil.com`) outright.
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/"
  return raw
}

export async function GET(req: NextRequest) {
  const target = safeRedirectTarget(req.nextUrl.searchParams.get("to"))

  const url = new URL(target, req.nextUrl.origin)
  // Carry forward any utm_* params the mail client preserved so the landing
  // page analytics still attribute the click correctly.
  for (const [k, v] of req.nextUrl.searchParams) {
    if (k.startsWith("utm_") && !url.searchParams.has(k)) {
      url.searchParams.set(k, v)
    }
  }

  return NextResponse.redirect(url, { status: 302 })
}
