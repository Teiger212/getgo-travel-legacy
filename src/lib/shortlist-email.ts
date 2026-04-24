import crypto from "node:crypto"
import { render } from "@react-email/render"
import { getTranslations } from "next-intl/server"
import { ShortlistComparisonEmail } from "@/emails/shortlist-comparison"
import { ShortlistNurtureEmail } from "@/emails/shortlist-nurture"
import type { Locale } from "@/i18n/config"
import { BASE_URL } from "@/lib/constants"

/**
 * @deprecated Alias of `Locale` from `@/i18n/config` retained for existing
 * imports. Prefer importing `Locale` directly in new code.
 */
export type ShortlistLocale = Locale

export interface ShortlistEmailItem {
  id: string
  slug: string
  productType: "cruise" | "tour"
  name: string
  price?: number
  durationLabel?: string
  rating?: number
  regionLabel?: string
  imageUrl?: string
  highlights?: string[]
}

export interface ShortlistRecipients {
  from: string
  replyTo: string
}

/**
 * Deterministic idempotency key for de-duplicating shortlist sends within 24h.
 * Same email + sorted slug set + locale + kind always produces the same hex
 * digest; slug order is normalized so a shortlist in different order doesn't
 * bypass the dedupe.
 */
export function buildIdempotencyKey(input: {
  email: string
  slugs: string[]
  locale: string
  kind: "email1" | "email2"
}): string {
  const canonical = JSON.stringify({
    email: input.email.trim().toLowerCase(),
    slugs: [...input.slugs].sort(),
    locale: input.locale,
    kind: input.kind,
  })
  return crypto.createHash("sha256").update(canonical).digest("hex")
}

export function determineProductType(items: ShortlistEmailItem[]): "cruise" | "tour" | "mixed" {
  const types = new Set(items.map((i) => i.productType))
  if (types.size === 1) {
    return [...types][0] as "cruise" | "tour"
  }
  return "mixed"
}

export function getShortlistUnsubscribeUrl(jobId: string): string {
  return `${BASE_URL}/api/shortlist/unsubscribe?token=${encodeURIComponent(jobId)}`
}

export function getShortlistRecipients(env: NodeJS.ProcessEnv = process.env): ShortlistRecipients {
  const fromEmail = env.RESEND_FROM_EMAIL?.trim() || "hello@send.getgotravel.com.vn"
  const fromName = env.RESEND_FROM_NAME?.trim() || "GetGo Travel"
  const replyTo = env.CONTACT_TO_EMAIL?.trim() || "hello@getgotravel.com.vn"
  return { from: `${fromName} <${fromEmail}>`, replyTo }
}

export async function buildShortlistEmail1(args: {
  locale: ShortlistLocale
  items: ShortlistEmailItem[]
  jobId: string
  unsubscribeUrl: string
  trackUrl: (productSlug: string) => string
}) {
  const t = await getTranslations({ locale: args.locale, namespace: "shortlist.email1" })
  const productType = determineProductType(args.items)
  const subjectKey =
    productType === "cruise"
      ? "subjectCruise"
      : productType === "tour"
        ? "subjectTour"
        : "subjectMixed"
  const subject = t(subjectKey, { count: args.items.length })

  const tipsKey = productType === "tour" ? "tipsTour" : "tipsCruise"
  const tipsHeadingKey = productType === "tour" ? "tipsHeadingTour" : "tipsHeadingCruise"
  const rawTips = t.raw(tipsKey)
  const decisionTips = Array.isArray(rawTips) ? (rawTips as string[]) : []

  const react = ShortlistComparisonEmail({
    locale: args.locale,
    heading: t("heading"),
    preheader: t("preheader"),
    items: args.items,
    tipsHeading: t(tipsHeadingKey),
    decisionTips,
    replyCta: t("replyCta"),
    viewDetailsLabel: t("viewDetails"),
    unsubscribeLabel: t("unsubscribe"),
    unsubscribeUrl: args.unsubscribeUrl,
    trackUrl: args.trackUrl,
  })

  const text = await render(react, { plainText: true })
  return { subject, react, text }
}

export async function buildShortlistEmail2(args: {
  locale: ShortlistLocale
  jobId: string
  unsubscribeUrl: string
  ctaUrl: string
}) {
  const t = await getTranslations({ locale: args.locale, namespace: "shortlist.email2" })
  const subject = t("subject")
  const react = ShortlistNurtureEmail({
    locale: args.locale,
    heading: t("heading"),
    preheader: t("preheader"),
    body: t("body"),
    cta: t("cta"),
    ctaUrl: args.ctaUrl,
    unsubscribeLabel: t("unsubscribe"),
    unsubscribeUrl: args.unsubscribeUrl,
  })
  const text = await render(react, { plainText: true })
  return { subject, react, text }
}

/**
 * UTM-tagged deep link to a product page. Used by the email template's
 * "View details" link on each item so click attribution lands in analytics.
 */
export function buildShortlistTrackUrl(
  productSlug: string,
  productType: "cruise" | "tour",
  campaign: "email1" | "email2",
  locale: ShortlistLocale,
): string {
  const pathPrefix = productType === "cruise" ? "/cruises" : "/tours"
  const localePrefix = locale === "en" ? "" : `/${locale}`
  const params = new URLSearchParams({
    utm_source: "shortlist",
    utm_medium: "email",
    utm_campaign: campaign,
    utm_content: productSlug,
  })
  return `${BASE_URL}${localePrefix}${pathPrefix}/${productSlug}?${params.toString()}`
}
