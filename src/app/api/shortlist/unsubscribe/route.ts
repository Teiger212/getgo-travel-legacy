import { type NextRequest, NextResponse } from "next/server"
import { groq } from "next-sanity"
import { cancelNurture } from "@/lib/shortlist/email-skip-check"
import { client } from "@/sanity/lib/client"

// GET  /api/shortlist/unsubscribe?token=<jobId>
// POST /api/shortlist/unsubscribe            (RFC 8058 one-click, token in body or query)
//
// GET is the link recipients click in Email 1. It cancels the pending Email 2
// and 302s to the locale-aware confirmation page.
// POST implements RFC 8058 one-click unsubscribe for Gmail/Yahoo 2024: the
// matching `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header lives on
// the outgoing email (Plan 03). Both paths share the same cancel primitive.

const LOCALE_QUERY = groq`*[_type=="nurtureJob" && _id==$id][0]{ locale }`

type SupportedLocale = "en" | "vi" | "zh" | "ko" | "ja"

async function resolveLocale(token: string): Promise<SupportedLocale> {
  if (!client) return "en"
  const doc = await client.fetch<{ locale?: string } | null>(LOCALE_QUERY, { id: token })
  const l = doc?.locale
  return l === "vi" || l === "zh" || l === "ko" || l === "ja" ? l : "en"
}

function confirmationUrl(origin: string, locale: SupportedLocale, ok: 0 | 1): URL {
  const prefix = locale === "en" ? "" : `/${locale}`
  return new URL(`${prefix}/shortlist/unsubscribe?ok=${ok}`, origin)
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")
  if (!token) {
    return NextResponse.redirect(confirmationUrl(req.nextUrl.origin, "en", 0))
  }

  const result = await cancelNurture(token, "unsubscribe")
  const locale = await resolveLocale(token)
  // Treat already-terminal as success — the user's intent is "stop sending,"
  // and we already have. Only surface `ok=0` when the token genuinely doesn't
  // resolve to a job we could act on.
  const ok: 0 | 1 = result.cancelled || result.reason === "already_terminal" ? 1 : 0
  return NextResponse.redirect(confirmationUrl(req.nextUrl.origin, locale, ok))
}

export async function POST(req: NextRequest) {
  let token = req.nextUrl.searchParams.get("token")
  if (!token) {
    // RFC 8058: one-click POST may carry the token in form data instead of the
    // query string.
    const form = await req.formData().catch(() => null)
    token = form?.get("token")?.toString() ?? null
  }
  if (!token) return new NextResponse(null, { status: 400 })

  await cancelNurture(token, "unsubscribe")
  return new NextResponse(null, { status: 200 })
}
