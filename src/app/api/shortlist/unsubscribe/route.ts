import { type NextRequest, NextResponse } from "next/server"
import { cancelNurtureByPersonId } from "@/lib/shortlist/email-skip-check"

// POST implements RFC 8058 one-click unsubscribe (paired with the outgoing
// email's `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header); GET is
// the in-email link. Both paths share the same cancel primitive.
//
// Token is a Twenty Person UUID. The localized confirmation page used to be
// resolved per-job from Sanity; with state moved to Twenty we always land on
// the English page. If per-locale confirmation matters later, encode the
// locale in the email's unsubscribe URL rather than reintroducing a CRM read.

function confirmationUrl(origin: string, ok: 0 | 1): URL {
  return new URL(`/shortlist/unsubscribe?ok=${ok}`, origin)
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")
  if (!token) {
    return NextResponse.redirect(confirmationUrl(req.nextUrl.origin, 0))
  }

  const result = await cancelNurtureByPersonId(token, "unsubscribe")
  // Already-cancelled / nothing-pending counts as success — the user's intent
  // is "stop sending" and the system already isn't sending. `ok=0` only
  // surfaces when the token doesn't resolve to a Person at all.
  const ok: 0 | 1 = result.cancelled || result.reason === "nothing_pending" ? 1 : 0
  return NextResponse.redirect(confirmationUrl(req.nextUrl.origin, ok))
}

export async function POST(req: NextRequest) {
  let token = req.nextUrl.searchParams.get("token")
  if (!token) {
    // RFC 8058 one-click POSTs may carry the token in form data, not the query string.
    const form = await req.formData().catch(() => null)
    token = form?.get("token")?.toString() ?? null
  }
  if (!token) return new NextResponse(null, { status: 400 })

  await cancelNurtureByPersonId(token, "unsubscribe")
  return new NextResponse(null, { status: 200 })
}
