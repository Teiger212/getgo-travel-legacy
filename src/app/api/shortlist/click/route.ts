import { type NextRequest, NextResponse } from "next/server"

// A click is NOT a commitment signal for a 14-60 day travel research cycle,
// so Email 2 ("still deciding?") stays scheduled. Cancellation fires only on
// explicit intent: contact-form submit, unsubscribe, or shortlist update.

function safeRedirectTarget(raw: string | null): string {
  if (!raw) return "/"
  // Open-redirect defense: require a single leading slash, reject
  // protocol-relative (`//evil.com`) and absolute URLs (`https://evil.com`).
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
