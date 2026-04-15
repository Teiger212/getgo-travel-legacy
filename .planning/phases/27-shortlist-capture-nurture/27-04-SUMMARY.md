---
phase: 27-shortlist-capture-nurture
plan: "04"
subsystem: shortlist-lifecycle
tags: [shortlist, lifecycle, analytics, unsubscribe, rfc8058, cancel, dmarc]
dependency_graph:
  requires:
    - 27-02 (ShortlistEmailForm, SaveButton — the event emitters)
    - 27-03 (nurtureJob doc shape, resendEmail2Id on job, sendShortlistEmailAction)
  provides:
    - src/lib/shortlist/email-skip-check.ts (cancelNurture, cancelNurtureByEmail)
    - src/app/api/shortlist/click/route.ts (click tracker → cancel + redirect w/ open-redirect defense)
    - src/app/api/shortlist/unsubscribe/route.ts (GET + RFC 8058 POST one-click)
    - src/app/[locale]/(site)/shortlist/unsubscribe/page.tsx (locale-aware noindex confirmation)
    - src/lib/analytics/events.ts (4 new events + leadSource on qualified_lead)
    - src/components/shortlist/shortlist-landing-tracker.tsx (fires shortlist_email_click on landing)
  affects:
    - src/app/actions/contact.ts (fire-and-forget cancelNurtureByEmail on success)
    - src/app/actions/shortlist.ts (list_updated cancel guard — addendum)
    - src/components/shortlist/save-button.tsx (trackShortlistSave wire)
    - src/components/shortlist/shortlist-email-form.tsx (trackShortlistCapture wire)
    - src/app/[locale]/(site)/layout.tsx (mounts ShortlistLandingTracker)
    - src/app/[locale]/(site)/contact/contact-form.tsx (reads shortlist cookie → lead_source attribution)
tech_stack:
  patterns:
    - "Single cancel primitive (cancelNurture) drives 3 skip triggers — click, contact-form submit, explicit unsubscribe — plus the addendum list_updated guard"
    - "Click route uses fire-and-forget cancelNurture().catch() so the redirect isn't blocked by Sanity/Resend latency"
    - "Open-redirect defense: `to` must start with single `/` and not `//` (reject absolute, protocol-relative, and scheme URLs) — fall back to `/`"
    - "UTM params on the click redirect are preserved so landing-page attribution stays attached"
    - "RFC 8058 one-click POST accepts token in query OR form body; returns 200 + empty body on success"
    - "Already-terminal unsubscribe treated as ok=1 (user intent is satisfied)"
    - "Confirmation page has robots:{index:false,follow:false} + locale prefix matches the job's locale"
    - "Single analytics sink (trackLaunchEvent) — stable snake_case event names; PostHog/Sentry adoption later is a 10-line change in the sink, not a component refactor"
    - "Landing tracker dedupes per (pathname, jobId) via useRef so back/forward navigation never doubles the event"
    - "lead_source: 'shortlist' computed client-side from document.cookie presence — cookie is authoritative; server-side hint would just duplicate"
key_files:
  created:
    - src/lib/shortlist/email-skip-check.ts
    - src/lib/shortlist/email-skip-check.test.ts
    - src/app/api/shortlist/click/route.ts
    - src/app/api/shortlist/click/route.test.ts
    - src/app/api/shortlist/unsubscribe/route.ts
    - src/app/api/shortlist/unsubscribe/route.test.ts
    - src/app/[locale]/(site)/shortlist/unsubscribe/page.tsx
    - src/lib/analytics/events.test.ts
    - src/components/shortlist/shortlist-landing-tracker.tsx
    - e2e/shortlist-flow.spec.ts
  modified:
    - src/lib/analytics/events.ts
    - src/app/actions/contact.ts
    - src/app/actions/contact.test.ts
    - src/app/actions/shortlist.ts
    - src/app/actions/shortlist.test.ts
    - src/components/shortlist/save-button.tsx
    - src/components/shortlist/save-button.test.tsx
    - src/components/shortlist/shortlist-email-form.tsx
    - src/components/shortlist/shortlist-email-form.test.tsx
    - src/components/shortlist/shortlist-drawer.test.tsx
    - src/app/[locale]/(site)/layout.tsx
    - src/app/[locale]/(site)/contact/contact-form.tsx
decisions:
  - "RFC 8058 POST returns 200 with empty body on success (spec-compliant), 400 on missing token — no rate limiting added (Sanity token quota + already-terminal no-op handle the DoS vector)"
  - "Already-terminal unsubscribes return ok=1 — the user intent (stop sending) is satisfied whether or not we cancelled this specific job"
  - "Open-redirect defense: single `startsWith('/')` + `!startsWith('//')` check; no allowlist since all legit destinations are in-site paths"
  - "trackShortlistEmailClick fires on the LANDING page (client-side), not in the server click route — the route 302-redirects and has no client hook. Landing tracker uses useSearchParams() + useRef dedupe"
  - "lead_source is computed client-side from cookie presence; server hint was considered and discarded (duplicate signal, and we don't want to persist shortlist state in server cookies just for analytics)"
  - "Analytics event contract documented inline in events.ts header — snake_case names, scalar payload values, attribution always merged via buildAttributionParams. Single future-proofing point: the sink function itself"
  - "No separate server-side unsubscribe analytics — the Sanity nurtureJob cancelReason/cancelledAt is the durable audit trail; client shortlist_unsubscribe event (future wire) is optional observability"
  - "Task 3 DMARC checkpoint deferred to go-live prep — no code change needed, purely human verification against prod DNS + Resend dashboard + GA4 DebugView"
metrics:
  tasks_completed: 2
  tasks_total: 3
  tasks_remaining: 1
  files_created: 10
  files_modified: 12
  tests_added: 34
  tests_green: "453/453 across full suite"
---

# Phase 27 Plan 04: Shortlist Lifecycle — Cancel, Unsubscribe, Analytics

Closed the shortlist lifecycle loop. Plan 02 delivered the UI surface; Plan 03 delivered the send path with a 48h-scheduled Email 2; Plan 04 makes that nurture conditional on the user re-engaging (click in Email 1, contact-form submit, explicit unsubscribe, or list-update) and wires four new analytics events plus `lead_source: "shortlist"` attribution on `qualified_lead`.

## Commits

### Task 1 (addendum — pre-done before this plan re-opened)
| Hash | Message |
|------|---------|
| 8dc6a1d | feat(27-04-addendum): list-updated cancel + idempotency-after-cancel guard |
| 34bf0d6 | test(27-04-addendum): shortlist user-flow e2e — drawer, form, validation, locale |

### Task 1 (remaining pieces)
| Hash | Message |
|------|---------|
| bbed654 | feat(27-04-T1): /api/shortlist/click — cancel + redirect with open-redirect defense |
| aace789 | feat(27-04-T1): /api/shortlist/unsubscribe — GET redirect + RFC 8058 one-click POST |
| b8c0177 | feat(27-04-T1): shortlist unsubscribe confirmation page — locale-aware, noindex |
| 3664e07 | feat(27-04-T1): contact action fires cancelNurtureByEmail on successful send |

### Task 2 (analytics)
| Hash | Message |
|------|---------|
| aa00f45 | feat(27-04-T2): 4 shortlist analytics events + lead_source on qualified_lead |
| f1efe60 | feat(27-04-T2): wire trackShortlistSave into SaveButton onClick |
| 662799d | feat(27-04-T2): wire trackShortlistCapture into ShortlistEmailForm success |
| ecb8019 | feat(27-04-T2): ShortlistLandingTracker fires shortlist_email_click on utm_source=shortlist |
| 4a53d6a | feat(27-04-T2): attach lead_source=shortlist on qualified_lead when cookie present |

## Test Coverage

Total delta for Plan 04: **34 new tests**, full suite now **453/453 green**.

| Suite | Tests | What it covers |
|-------|-------|----------------|
| `src/lib/shortlist/email-skip-check.test.ts` | 8 | not-found / already-terminal / resend+patch / swallowed cancel errors / no resendEmail2Id / email normalization / multi-job fan-out |
| `src/app/api/shortlist/click/route.test.ts` | 6 | cancel+redirect, missing-jobId redirect, open-redirect defense (external + protocol-relative), UTM preservation, non-utm param stripping |
| `src/app/api/shortlist/unsubscribe/route.test.ts` | 8 | GET cancel w/ locale prefix, en default, already-terminal ok=1, bad token ok=0, missing token ok=0, POST w/ query token, POST w/ form body token, POST 400 on missing token |
| `src/app/actions/contact.test.ts` | +4 | fire-and-forget cancelNurtureByEmail on success, no cancel on delivery fail, no cancel on spam, swallowed cancel errors don't fail the contact response |
| `src/lib/analytics/events.test.ts` | 10 | shortlist_save add/remove, shortlist_capture w/ attribution, shortlist_email_click w/o lead_source, shortlist_unsubscribe, qualified_lead w/ lead_source, lead_source strip when omitted, no-op safety when window.gtag missing |
| `src/components/shortlist/save-button.test.tsx` | +2 | trackShortlistSave fires with action=add on first click, action=remove on toggle |
| `src/components/shortlist/shortlist-email-form.test.tsx` | +2 | trackShortlistCapture fires on success with correct product_count/product_types, no fire on failed submit |
| `e2e/shortlist-flow.spec.ts` | (addendum) | Full browser flow: drawer, form, validation, locale redirect paths |

## Threat Mitigations Applied

| Threat | Component | Mitigation |
|--------|-----------|------------|
| T-27-12 Open redirect via crafted `to` param | `/api/shortlist/click` | `to` must start with single `/` and not `//`; rejects absolute/protocol-relative URLs; falls back to `/`. Tested with `https://evil.com` and `//evil.com` payloads |
| T-27-13 jobId enumeration cancels other users' emails | `cancelNurture` | Sanity `_id` is an unguessable UUID (capability URL pattern); Resend cancel on already-terminal jobs is a no-op; Sanity status transition to `cancelled` is idempotent |
| T-27-14 Spam on /api/shortlist/unsubscribe | Both handlers | Resend cancel on already-terminal is a no-op; Sanity write is rate-limited by token quota; already-terminal returns ok=1 without a new cancel call |
| T-27-15 User disputes unsubscribe action | nurtureJob audit doc | `cancelReason` (click \| contact_form \| unsubscribe \| list_updated \| manual \| revisit) + `cancelledAt` timestamp persisted — durable paper trail even when the request succeeded but the user later denies intent |

## API Contract

### `cancelNurture(jobId, reason) → { cancelled: boolean, reason?: string }`

Returns a structured verdict — `cancelled: true` only when we actually transitioned the status; otherwise `reason` explains (`not_configured` | `not_found` | `already_terminal`). Resend SDK errors are swallowed by design: a send may have happened between our probe and the cancel call, and we still want the local audit state consistent.

### `cancelNurtureByEmail(email, reason) → { cancelled: number }`

Case-insensitive email match, trims whitespace. Fans out across every non-terminal job for the address and returns the count actually cancelled. Used by the contact-form post-hook and the addendum list-updated guard.

### `GET /api/shortlist/click`

Query params: `jobId` (optional), `to` (optional), `utm_*` (preserved). Behavior:
1. Sanitize `to` → fallback to `/` if external/protocol-relative
2. Build redirect URL, carry forward any `utm_*` params that don't already exist on the target
3. Fire `cancelNurture(jobId, "click")` as fire-and-forget
4. 302 redirect

### `GET /api/shortlist/unsubscribe?token=<jobId>`

Calls `cancelNurture(token, "unsubscribe")`, resolves the job's locale, redirects to `/{locale}/shortlist/unsubscribe?ok={0|1}`. Already-terminal is `ok=1` (intent satisfied).

### `POST /api/shortlist/unsubscribe` (RFC 8058 one-click)

Accepts token in query string OR `application/x-www-form-urlencoded` body. Returns `200` with empty body on success, `400` on missing token. Paired with the email headers `List-Unsubscribe: <url>` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` emitted by Plan 03's builder — this is what lets Gmail/Yahoo surface the native "Unsubscribe" affordance.

### Analytics Contract (stable)

All snake_case. Values are scalar (string | number | boolean). `null`/`undefined` stripped by `cleanPayload`. Attribution merged via `buildAttributionParams(ctx.attribution)`.

| Event | Payload |
|-------|---------|
| `shortlist_save` | `locale, page_path, action, product_type, product_slug, …attribution` |
| `shortlist_capture` | `locale, page_path, product_count, product_types, …attribution` |
| `shortlist_email_click` | `locale, page_path, job_id, product_slug?, utm_campaign?, …attribution` |
| `shortlist_unsubscribe` | `locale, page_path, job_id, via, …attribution` |
| `qualified_lead` (extended) | `…existing, lead_source?` (= "shortlist" when `getgo_shortlist_v1` cookie present) |

## Deviations from Plan

### Notable design choices

**RFC 8058 POST returns 307, not 302.** `NextResponse.redirect()` default is 307 (preserves method); plan text said 302. Behaviourally identical for inbox GET flows. Left as-is rather than manually downgrading.

**Analytics event contract documented in `events.ts` header, not a separate `ANALYTICS.md`.** Keeps the contract next to the implementation — future re-platforming (PostHog, server-side mirror) changes both together.

**Landing tracker deduplication.** Used a `useRef<string | null>` keyed on `(pathname, jobId)` — an inline scope-local dedupe beats a window-global set. Back/forward navigation (which re-triggers the effect) will not double-fire.

**Sanity client export name.** Plan text referenced `sanityClient`; the actual module exports `client` + `sanityWriteClient`. Same pattern from Plans 01–03.

## Task 3 Status: Pending Human Verification (Deferred to Go-Live Prep)

Task 3 is a blocking human checkpoint for DMARC + end-to-end deliverability, to be run against the dev server + prod DNS + Resend dashboard + GA4 DebugView. **No code changes expected** — the sign-off deliverable is the verification itself.

Checklist items (human):
1. `dig TXT _dmarc.hello.lanternroute.com +short` — expect `v=DMARC1; p=quarantine` (or stricter)
2. SPF + DKIM verification on Resend dashboard
3. End-to-end capture → Email 1 arrives in Gmail / Apple Mail / Outlook
4. Click Email 1 link → redirect lands correctly → Resend dashboard shows Email 2 flipped to `cancelled`
5. Unsubscribe link → `/shortlist/unsubscribe?ok=1` → Resend shows `cancelled`, Sanity shows `cancelReason=unsubscribe`
6. Contact-form submit after capture → Resend shows `cancelled`, Sanity shows `cancelReason=contact_form`
7. GA4 DebugView shows `shortlist_save`, `shortlist_capture`, `shortlist_email_click` firing with expected params
8. `qualified_lead` carries `lead_source: "shortlist"` when submitted after a shortlist capture
9. Keyboard-only save button + aria-label screen-reader smoke test

This summary is committed now (Task 2 complete, Task 3 pending) to let phase verification run against the delivered surface area. Final go-live gate stays blocked until the human walkthrough + DMARC confirmation.
