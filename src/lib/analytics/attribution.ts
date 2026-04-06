const ATTRIBUTION_STORAGE_KEY = "lanternroute.analytics.attribution.v1"

const TRACKED_QUERY_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "fbclid",
] as const

export interface AttributionSnapshot {
  capturedAt: string
  locale: string
  landingPath: string
  referrer?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmTerm?: string
  utmContent?: string
  gclid?: string
  fbclid?: string
  product?: string
  inquiryType?: string
  cabin?: string
  guests?: string
  checkin?: string
}

export interface AttributionState {
  firstTouch: AttributionSnapshot | null
  lastTouch: AttributionSnapshot | null
}

interface CaptureAttributionInput {
  locale: string
  pathname: string
  search?: string
  referrer?: string
}

function cleanValue(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function isAttributionSnapshot(value: unknown): value is AttributionSnapshot {
  if (!value || typeof value !== "object") {
    return false
  }

  const snapshot = value as Record<string, unknown>
  return (
    typeof snapshot.capturedAt === "string" &&
    typeof snapshot.landingPath === "string" &&
    typeof snapshot.locale === "string"
  )
}

function isAttributionState(value: unknown): value is AttributionState {
  if (!value || typeof value !== "object") {
    return false
  }

  const state = value as Record<string, unknown>
  const firstTouch = state.firstTouch
  const lastTouch = state.lastTouch

  return (
    (firstTouch === null || isAttributionSnapshot(firstTouch)) &&
    (lastTouch === null || isAttributionSnapshot(lastTouch))
  )
}

function getSearchParams(search = "") {
  const normalized = search.startsWith("?") ? search.slice(1) : search
  return new URLSearchParams(normalized)
}

function getExternalReferrer(referrer: string | undefined): string | undefined {
  const normalizedReferrer = cleanValue(referrer)
  if (!normalizedReferrer || typeof window === "undefined") {
    return normalizedReferrer
  }

  try {
    const referrerUrl = new URL(normalizedReferrer)
    if (referrerUrl.origin === window.location.origin) {
      return undefined
    }
  } catch {
    return normalizedReferrer
  }

  return normalizedReferrer
}

function buildSnapshot({
  locale,
  pathname,
  referrer,
  search,
}: CaptureAttributionInput): AttributionSnapshot {
  const searchParams = getSearchParams(search)

  return {
    capturedAt: new Date().toISOString(),
    locale,
    landingPath: pathname,
    referrer: getExternalReferrer(referrer),
    utmSource: cleanValue(searchParams.get("utm_source")),
    utmMedium: cleanValue(searchParams.get("utm_medium")),
    utmCampaign: cleanValue(searchParams.get("utm_campaign")),
    utmTerm: cleanValue(searchParams.get("utm_term")),
    utmContent: cleanValue(searchParams.get("utm_content")),
    gclid: cleanValue(searchParams.get("gclid")),
    fbclid: cleanValue(searchParams.get("fbclid")),
    product: cleanValue(searchParams.get("product")),
    inquiryType: cleanValue(searchParams.get("type")),
    cabin: cleanValue(searchParams.get("cabin")),
    guests: cleanValue(searchParams.get("guests")),
    checkin: cleanValue(searchParams.get("checkin")),
  }
}

export function hasTrackedQueryParams(search = ""): boolean {
  const searchParams = getSearchParams(search)
  return TRACKED_QUERY_PARAMS.some((key) => cleanValue(searchParams.get(key)))
}

export function parseAttributionSnapshot(
  value: string | null | undefined,
): AttributionSnapshot | null {
  if (!value) {
    return null
  }

  try {
    const parsed = JSON.parse(value)
    return isAttributionSnapshot(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function serializeAttributionSnapshot(snapshot: AttributionSnapshot | null): string {
  return snapshot ? JSON.stringify(snapshot) : ""
}

export function readAttributionState(): AttributionState {
  if (typeof window === "undefined") {
    return { firstTouch: null, lastTouch: null }
  }

  const raw = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY)
  if (!raw) {
    return { firstTouch: null, lastTouch: null }
  }

  try {
    const parsed = JSON.parse(raw)
    return isAttributionState(parsed) ? parsed : { firstTouch: null, lastTouch: null }
  } catch {
    return { firstTouch: null, lastTouch: null }
  }
}

export function writeAttributionState(state: AttributionState) {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(state))
}

export function captureAttributionState(input: CaptureAttributionInput): AttributionState {
  const snapshot = buildSnapshot(input)
  const currentState = readAttributionState()
  const nextState: AttributionState = {
    firstTouch: currentState.firstTouch ?? snapshot,
    lastTouch: snapshot,
  }

  writeAttributionState(nextState)
  return nextState
}
