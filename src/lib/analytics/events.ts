"use client"

import type { AttributionState } from "@/lib/analytics/attribution"

// Analytics event contract.
//
// Single sink: every event goes through `trackLaunchEvent`, which today
// dispatches to `window.gtag` (GA4). When a second destination lands
// (PostHog, Segment, server-side mirror via `posthog-node`), the adapter
// goes in `trackLaunchEvent` and nowhere else — component call sites are
// already decoupled.
//
// Stable contract:
// - Event names are snake_case and treated as durable (GA4 funnels and
//   dashboards reference them by string). Rename = breaking change.
// - Payload keys are snake_case. Values are scalar (string | number |
//   boolean). Null/undefined is stripped by `cleanPayload`.
// - Attribution is always merged via `buildAttributionParams(ctx.attribution)`
//   — never hand-rolled per event.

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export type LaunchAnalyticsEvent =
  | "landing_page_view"
  | "cta_click"
  | "contact_form_view"
  | "contact_form_start"
  | "contact_form_submit"
  | "contact_form_success"
  | "qualified_lead"
  | "filter_applied"
  | "shortlist_save"
  | "shortlist_capture"
  | "shortlist_email_click"
  | "shortlist_unsubscribe"

interface EventContext {
  locale: string
  pagePath: string
  product?: string
  inquiryType?: string
  cabin?: string
  guests?: string
  checkin?: string
  attribution?: AttributionState
}

interface ContactCtaEventContext extends EventContext {
  destinationPath: string
  surface: string
}

interface LandingPageViewContext {
  locale: string
  pagePath: string
  pageType: string
  attribution?: AttributionState
}

function cleanPayload(
  payload: Record<string, boolean | number | string | undefined>,
): Record<string, boolean | number | string> {
  const entries = Object.entries(payload).filter(([, value]) => {
    if (typeof value === "string") {
      return value.trim().length > 0
    }

    return value !== undefined
  })

  return Object.fromEntries(entries) as Record<string, boolean | number | string>
}

function buildAttributionParams(attribution: AttributionState | undefined) {
  const snapshot = attribution?.lastTouch ?? attribution?.firstTouch
  if (!snapshot) {
    return {}
  }

  return {
    attribution_landing_path: snapshot.landingPath,
    attribution_locale: snapshot.locale,
    attribution_referrer: snapshot.referrer,
    attribution_source: snapshot.utmSource,
    attribution_medium: snapshot.utmMedium,
    attribution_campaign: snapshot.utmCampaign,
    attribution_term: snapshot.utmTerm,
    attribution_content: snapshot.utmContent,
    attribution_gclid: snapshot.gclid,
    attribution_fbclid: snapshot.fbclid,
  }
}

export function trackLaunchEvent(
  eventName: LaunchAnalyticsEvent,
  payload: Record<string, boolean | number | string | undefined>,
) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return
  }

  window.gtag("event", eventName, cleanPayload(payload))
}

export function getPageType(pathname: string): string {
  if (pathname === "/") return "home"
  if (pathname.endsWith("/contact")) return "contact"
  if (pathname.includes("/cruises/")) return "cruise_detail"
  if (pathname.includes("/tours/")) return "tour_detail"
  if (pathname.includes("/blog/")) return "blog_detail"
  if (pathname.endsWith("/about")) return "about"
  if (pathname.endsWith("/explore")) return "explore"
  return "content"
}

export function trackLandingPageView({
  attribution,
  locale,
  pagePath,
  pageType,
}: LandingPageViewContext) {
  trackLaunchEvent("landing_page_view", {
    locale,
    page_path: pagePath,
    page_type: pageType,
    ...buildAttributionParams(attribution),
  })
}

export function trackContactCtaClick({
  attribution,
  cabin,
  checkin,
  destinationPath,
  guests,
  inquiryType,
  locale,
  pagePath,
  product,
  surface,
}: ContactCtaEventContext) {
  trackLaunchEvent("cta_click", {
    locale,
    page_path: pagePath,
    destination_path: destinationPath,
    cta_surface: surface,
    product,
    inquiry_type: inquiryType,
    cabin,
    guests,
    checkin,
    ...buildAttributionParams(attribution),
  })
}

export function trackContactFormView(context: EventContext) {
  trackLaunchEvent("contact_form_view", {
    locale: context.locale,
    page_path: context.pagePath,
    product: context.product,
    inquiry_type: context.inquiryType,
    cabin: context.cabin,
    guests: context.guests,
    checkin: context.checkin,
    ...buildAttributionParams(context.attribution),
  })
}

export function trackContactFormStart(context: EventContext) {
  trackLaunchEvent("contact_form_start", {
    locale: context.locale,
    page_path: context.pagePath,
    product: context.product,
    inquiry_type: context.inquiryType,
    cabin: context.cabin,
    guests: context.guests,
    checkin: context.checkin,
    ...buildAttributionParams(context.attribution),
  })
}

export function trackContactFormSubmit(context: EventContext) {
  trackLaunchEvent("contact_form_submit", {
    locale: context.locale,
    page_path: context.pagePath,
    product: context.product,
    inquiry_type: context.inquiryType,
    cabin: context.cabin,
    guests: context.guests,
    checkin: context.checkin,
    ...buildAttributionParams(context.attribution),
  })
}

export function trackContactFormSuccess(context: EventContext) {
  trackLaunchEvent("contact_form_success", {
    locale: context.locale,
    page_path: context.pagePath,
    product: context.product,
    inquiry_type: context.inquiryType,
    cabin: context.cabin,
    guests: context.guests,
    checkin: context.checkin,
    delivery_confirmed: true,
    ...buildAttributionParams(context.attribution),
  })
}

export function trackQualifiedLead(context: EventContext & { leadSource?: string }) {
  trackLaunchEvent("qualified_lead", {
    locale: context.locale,
    page_path: context.pagePath,
    product: context.product,
    inquiry_type: context.inquiryType,
    cabin: context.cabin,
    guests: context.guests,
    checkin: context.checkin,
    delivery_confirmed: true,
    lead_source: context.leadSource,
    ...buildAttributionParams(context.attribution),
  })
}

interface FilterAppliedContext {
  locale: string
  pagePath: string
  page: string
  filterKey: string
  filterValue: string
  action: "add" | "remove" | "set"
  attribution?: AttributionState
}

export function trackFilterApplied({
  action,
  attribution,
  filterKey,
  filterValue,
  locale,
  page,
  pagePath,
}: FilterAppliedContext) {
  trackLaunchEvent("filter_applied", {
    locale,
    page_path: pagePath,
    page,
    filter_key: filterKey,
    filter_value: filterValue,
    filter_action: action,
    ...buildAttributionParams(attribution),
  })
}

interface ShortlistSaveContext {
  locale: string
  pagePath: string
  action: "add" | "remove"
  productType: "cruise" | "tour"
  productSlug: string
  attribution?: AttributionState
}

export function trackShortlistSave({
  action,
  attribution,
  locale,
  pagePath,
  productSlug,
  productType,
}: ShortlistSaveContext) {
  trackLaunchEvent("shortlist_save", {
    locale,
    page_path: pagePath,
    action,
    product_type: productType,
    product_slug: productSlug,
    ...buildAttributionParams(attribution),
  })
}

interface ShortlistCaptureContext {
  locale: string
  pagePath: string
  productCount: number
  productTypes: "cruise" | "tour" | "mixed"
  attribution?: AttributionState
}

export function trackShortlistCapture({
  attribution,
  locale,
  pagePath,
  productCount,
  productTypes,
}: ShortlistCaptureContext) {
  trackLaunchEvent("shortlist_capture", {
    locale,
    page_path: pagePath,
    product_count: productCount,
    product_types: productTypes,
    ...buildAttributionParams(attribution),
  })
}

interface ShortlistEmailClickContext {
  locale: string
  pagePath: string
  jobId: string
  productSlug?: string
  utmCampaign?: string
  attribution?: AttributionState
}

export function trackShortlistEmailClick({
  attribution,
  jobId,
  locale,
  pagePath,
  productSlug,
  utmCampaign,
}: ShortlistEmailClickContext) {
  trackLaunchEvent("shortlist_email_click", {
    locale,
    page_path: pagePath,
    job_id: jobId,
    product_slug: productSlug,
    utm_campaign: utmCampaign,
    ...buildAttributionParams(attribution),
  })
}

interface ShortlistUnsubscribeContext {
  locale: string
  pagePath: string
  jobId: string
  via: "one_click" | "link"
  attribution?: AttributionState
}

export function trackShortlistUnsubscribe({
  attribution,
  jobId,
  locale,
  pagePath,
  via,
}: ShortlistUnsubscribeContext) {
  trackLaunchEvent("shortlist_unsubscribe", {
    locale,
    page_path: pagePath,
    job_id: jobId,
    via,
    ...buildAttributionParams(attribution),
  })
}
