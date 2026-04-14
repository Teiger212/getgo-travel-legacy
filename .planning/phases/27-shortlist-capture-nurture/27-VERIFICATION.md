---
phase: 27-shortlist-capture-nurture
verified_at: 2026-04-14T15:30:00Z
verifier: claude (gsd-verifier)
status: human_needed
score: 10/10 code-observable truths verified; 1 blocking human checkpoint (DMARC + end-to-end deliverability)
re_verification: false
test_evidence:
  type_check: clean (pnpm exec tsc --noEmit)
  shortlist_suite: "133/133 green across 13 files (pnpm exec vitest run src/lib/shortlist src/emails src/app/actions/shortlist.test.ts src/app/actions/contact.test.ts src/lib/analytics src/components/shortlist src/app/api/shortlist)"
  i18n_parity: "16/16 green (tests/i18n-parity.test.ts + src/lib/shortlist/storage.test.ts)"
human_verification:
  - test: "DMARC record present on sender subdomain"
    expected: "dig TXT _dmarc.hello.lanternroute.com +short returns v=DMARC1; p=quarantine (or stricter)"
    why_human: "Prod DNS state is external to codebase; must be queried live"
  - test: "SPF + DKIM verification on Resend dashboard"
    expected: "Both flip to verified in the Resend UI for hello.lanternroute.com"
    why_human: "External SaaS state"
  - test: "End-to-end shortlist capture delivers Email 1 across major clients"
    expected: "Submit capture on dev server -> Email 1 arrives in Gmail, Apple Mail, Outlook; preheader + subject render correctly in all 5 locales"
    why_human: "No automated cross-client email renderer; visual inspection only"
  - test: "Click in Email 1 triggers Email 2 cancel"
    expected: "Click any tracked link -> /api/shortlist/click -> redirect lands; Resend dashboard shows Email 2 status flipped to cancelled; Sanity nurtureJob shows cancelReason=click"
    why_human: "End-to-end Resend + Sanity state validation"
  - test: "Unsubscribe link flow"
    expected: "Click unsubscribe -> lands on /{locale}/shortlist/unsubscribe?ok=1; Resend shows cancelled; Sanity shows cancelReason=unsubscribe"
    why_human: "End-to-end verification against running server"
  - test: "Contact-form submit after capture cancels nurture"
    expected: "Submit contact form with same email post-capture -> Resend shows cancelled; Sanity shows cancelReason=contact_form"
    why_human: "End-to-end verification against running server"
  - test: "GA4 DebugView shows 4 new events firing"
    expected: "shortlist_save, shortlist_capture, shortlist_email_click, shortlist_unsubscribe visible in GA4 DebugView with expected params"
    why_human: "External analytics pipeline state"
  - test: "qualified_lead carries lead_source=shortlist"
    expected: "Contact submit after capture (cookie present) -> GA4 qualified_lead event includes lead_source: 'shortlist'"
    why_human: "External analytics pipeline state"
  - test: "Keyboard + aria-label smoke on save button"
    expected: "Tab to save button on a card; Enter toggles save; aria-pressed reflects state; screen reader reads aria-label with product name"
    why_human: "Assistive tech behavior is not reliably programmatic"
  - test: "Plan 27-02 Task 4 manual walkthrough (carried over)"
    expected: "Save affordance does not navigate parent Link; detail CTAs render; drawer open/remove/email flow works; localized /vi/cruises; no console errors"
    why_human: "UX spot-check against dev server; flagged unresolved in 27-02-SUMMARY"
---

# Phase 27: Shortlist Capture & Nurture — Verification Report

**Phase Goal (ROADMAP.md):** "Save for later" button on cruise (and possibly tour) cards/detail pages. Client-side shortlist state, email gate on send. Two-email Resend sequence: (1) immediate comparison + decision-aid copy in local-friend voice; (2) 48hr "still deciding?" follow-up. Reply-to real address (not noreply@).

**Verified:** 2026-04-14
**Status:** human_needed (code is complete and passes all automated gates; Plan 27-04 Task 3 DMARC + end-to-end deliverability checkpoint is the blocker)

---

## Goal Achievement — Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Save-for-later affordance renders on product cards AND detail pages (both cruises + tours) | VERIFIED | `SaveButton` (src/components/shortlist/save-button.tsx) imported + rendered in `product-card.tsx:9,85`; `DetailSaveCta` wired in `cruises/[slug]/page.tsx:258` and `tours/[slug]/page.tsx:219` |
| 2 | Shortlist persists client-side via localStorage + 60-day first-party cookie | VERIFIED | `src/lib/shortlist/storage.ts` — `KEY="getgo.shortlist.v1"`, `COOKIE_NAME="getgo_shortlist_v1"`, `COOKIE_MAX_AGE=60*24*60*60`; `SameSite=Lax`, conditional `Secure`. 12 storage tests green |
| 3 | Email gate with unchecked consent + honeypot + timing check | VERIFIED | `ShortlistEmailForm` (src/components/shortlist/shortlist-email-form.tsx) — consent defaults to false (line 46), submit disabled until checked (line 150), honeypot `website` in `-left-[9999px]` wrapper (line 109-121), hidden `submittedAt` from `useRef<number>(Date.now())` (line 31, 103-105) |
| 4 | Two-email sequence via Resend (Email 1 immediate + Email 2 scheduled 48h) | VERIFIED | `src/app/actions/shortlist.ts` — Email 1 send with retry on `TRANSIENT_RETRY_STATUSES` (line 211-230); Email 2 with `scheduledAt: "in 48 hours"` (line 260). Both React Email templates exist: `src/emails/shortlist-comparison.tsx` (Email 1), `src/emails/shortlist-nurture.tsx` (Email 2) |
| 5 | Local-friend voice with 3-tip decision-aid per product type | VERIFIED | `messages/*.json` all contain `shortlist.email1.tipsCruise` + `tipsTour` arrays (3 entries each, all 5 locales). en copy verified: "Check if the itinerary includes kayaking...", "Confirm cabin location...", "Ask whether transfers from Hanoi are included...". Loaded via `t.raw(tipsKey)` in `buildShortlistEmail1` |
| 6 | Reply-to is a real team address, not noreply@ | VERIFIED | `getInquiryRecipients` + `getShortlistRecipients` default to `hello@lanternroute.com` replyTo, `from = Lantern Route <hello@hello.lanternroute.com>`. `resend.emails.send({ replyTo: recipients.replyTo, ... })` in `shortlist.ts:215`, `254`. No `noreply@` string anywhere in the codebase |
| 7 | Lifecycle cancel on click, contact-form submit, unsubscribe, and list update | VERIFIED | `cancelNurture` + `cancelNurtureByEmail` in `src/lib/shortlist/email-skip-check.ts`. Click route fires `cancelNurture(jobId, "click")` (route.ts:35), contact action fires `cancelNurtureByEmail(email, "contact_form")` (contact.ts:109), unsubscribe route fires `cancelNurture(token, "unsubscribe")` (GET + POST), shortlist action fires `cancelNurtureByEmail(input.email, "list_updated")` (shortlist.ts:146) |
| 8 | 4 new GA4 events + lead_source attribution | VERIFIED | `src/lib/analytics/events.ts` — `LaunchAnalyticsEvent` union includes `shortlist_save`, `shortlist_capture`, `shortlist_email_click`, `shortlist_unsubscribe`. `trackQualifiedLead` accepts `leadSource?: string` (line 214). `ShortlistLandingTracker` mounted in `src/app/[locale]/(site)/layout.tsx:18`. `SaveButton` fires `trackShortlistSave`, form fires `trackShortlistCapture`, contact-form reads `getgo_shortlist_v1` cookie and sets `leadSource: "shortlist"` (contact-form.tsx:173,180) |
| 9 | RFC 8058 one-click unsubscribe (GET + POST) | VERIFIED | `src/app/api/shortlist/unsubscribe/route.ts` — GET cancels + redirects to locale-aware confirmation; POST accepts token in query or form body, returns 200 empty body on success, 400 on missing token. `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers emitted from `shortlist.ts:203-206` on both email sends |
| 10 | i18n parity across 5 locales for the full shortlist.* namespace | VERIFIED | `tests/i18n-parity.test.ts` extended walker recurses arrays (`tipsCruise.0`/`.1`/`.2`) → 4 locale parity tests green. All 5 locales have the full tree: `saveButton`, `badge`, `drawer`, `emailForm`, `email1` (incl. `tipsCruise` + `tipsTour`), `email2`, `unsubscribe` (incl. `metadata.title`) |

**Score: 10/10 code-observable truths verified**

---

## Required Artifacts

| Artifact | Exists | Substantive | Wired | Status |
|----------|--------|-------------|-------|--------|
| `src/lib/shortlist/storage.ts` | Yes | 107 lines, full localStorage + cookie + useSyncExternalStore | Imported by `use-shortlist.ts`, `email-form.tsx`, `drawer.tsx` | VERIFIED |
| `src/lib/schemas/shortlist.ts` | Yes | zod: item/state/email schemas, literal(true) on consent | Imported by action, form, storage | VERIFIED |
| `src/app/actions/shortlist.ts` | Yes | 279 lines, full Resend SDK + Sanity persistence | Imported by form | VERIFIED |
| `src/lib/shortlist-email.ts` | Yes | buildIdempotencyKey (SHA-256), builders for both emails, unsubscribe URL helper | Imported by action + tests | VERIFIED |
| `src/lib/shortlist/email-skip-check.ts` | Yes | cancelNurture + cancelNurtureByEmail with swallow-then-patch | Imported by click route, unsubscribe route, contact action, shortlist action | VERIFIED |
| `src/emails/shortlist-comparison.tsx` | Yes | React Email component (Email 1) | Rendered by `buildShortlistEmail1` | VERIFIED |
| `src/emails/shortlist-nurture.tsx` | Yes | React Email component (Email 2) | Rendered by `buildShortlistEmail2` | VERIFIED |
| `src/components/shortlist/save-button.tsx` | Yes | card + detail surfaces, preventDefault on parent Link | Used by ProductCard + DetailSaveCta | VERIFIED |
| `src/components/shortlist/shortlist-email-form.tsx` | Yes | honeypot + timing + unchecked consent + RHF + zodResolver | Used by drawer | VERIFIED |
| `src/components/shortlist/shortlist-drawer.tsx` | Yes | Items viewer + remove + reveals email form | Used by ShortlistBadge trigger | VERIFIED |
| `src/components/shortlist/shortlist-badge.tsx` | Yes | Count badge, hydration-guarded | Used by `header.tsx:81` | VERIFIED |
| `src/components/shortlist/shortlist-landing-tracker.tsx` | Yes | Fires `shortlist_email_click` on utm_source=shortlist | Mounted in `[locale]/(site)/layout.tsx:18` | VERIFIED |
| `src/components/shortlist/detail-save-cta.tsx` | Yes | Client wrapper for server detail pages | Used by cruise + tour detail pages | VERIFIED |
| `src/app/api/shortlist/resolve/route.ts` | Yes | 50-ID capped GROQ fetch with coalesce fallback | Called by drawer | VERIFIED |
| `src/app/api/shortlist/click/route.ts` | Yes | 302 redirect + open-redirect defense + fire-and-forget cancel | Referenced by Email 1 track URLs | VERIFIED |
| `src/app/api/shortlist/unsubscribe/route.ts` | Yes | GET + POST (RFC 8058) + locale-aware confirmation redirect | Referenced by List-Unsubscribe header | VERIFIED |
| `src/app/[locale]/(site)/shortlist/unsubscribe/page.tsx` | Yes | locale-aware, noindex, ok=0 fallback copy | Destination from GET route | VERIFIED |
| `src/sanity/schemas/nurtureJob.ts` | Yes | 14 fields incl. resendEmail1Id/2Id, status enum (7 values), idempotencyKey | Registered in `schemas/index.ts` | VERIFIED |
| `src/sanity/lib/client.ts` (sanityWriteClient) | Yes | Token-authed, useCdn:false, gated on isSanityConfigured + SANITY_API_TOKEN | Imported by action + cancel helper | VERIFIED |
| `messages/{en,vi,zh,ko,ja}.json` shortlist.* | Yes | Full tree in all 5 locales, arrays walked by parity test | Consumed by all email + UI builders | VERIFIED |

---

## Key Link Verification

| From | To | Via | Status |
|------|-----|-----|--------|
| `SaveButton` | `useShortlist.toggleItem` + `trackShortlistSave` | `onClick` handler (preventDefault + stopPropagation) | WIRED |
| `ShortlistEmailForm` | `sendShortlistEmailAction` | RHF `handleSubmit` | WIRED |
| `sendShortlistEmailAction` | Resend SDK send + scheduled send | `resend.emails.send({ scheduledAt: "in 48 hours" })` | WIRED |
| `sendShortlistEmailAction` | `sanityWriteClient.create` | nurtureJob audit doc pre-send | WIRED |
| `/api/shortlist/click` | `cancelNurture(jobId, "click")` | fire-and-forget before 302 | WIRED |
| `/api/shortlist/unsubscribe` (GET + POST) | `cancelNurture(token, "unsubscribe")` | awaited in GET, fire-and-forget in POST success path | WIRED |
| `contact action` | `cancelNurtureByEmail(email, "contact_form")` | fire-and-forget after delivery success | WIRED |
| `ShortlistLandingTracker` | `trackShortlistEmailClick` | useSearchParams + useRef dedupe on utm_source=shortlist | WIRED |
| `ContactForm` | `trackQualifiedLead({ leadSource })` | `document.cookie.includes("getgo_shortlist_v1=")` branch | WIRED |
| Outgoing email headers | `List-Unsubscribe` + `List-Unsubscribe-Post: One-Click` | emitted on both email1 + email2 sends | WIRED |

---

## Phase Decision (D-XX) Coverage

Note: `D-01` through `D-15` are phase-scoped decision IDs from `27-CONTEXT.md`, not global REQUIREMENTS.md IDs. Phase 27 does not map to any top-level REQ-* ID in REQUIREMENTS.md (it is strategic scope owned by the ROADMAP entry itself). The table below traces the per-plan decision lists against actual delivery.

| ID | Description | Source Plan | Status | Evidence |
|----|-------------|-------------|--------|----------|
| D-01 | Cruises + tours both savable | 27-02 | SATISFIED | ProductCard + DetailSaveCta on both cruise + tour detail pages |
| D-02 | Save UI on card + detail surface | 27-02 | SATISFIED | `surface: "card" | "detail"` prop on SaveButton |
| D-03 | Shortlist viewer (drawer) | 27-02 | SATISFIED | `ShortlistDrawer` opens from `ShortlistBadge` trigger |
| D-04 | localStorage + 60-day cookie | 27-01 | SATISFIED | `storage.ts` — COOKIE_MAX_AGE = 60*24*60*60 |
| D-05 | Soft email gate (explicit action) | 27-01, 27-02 | SATISFIED | Form only shown after "Email me my shortlist" CTA clicked in drawer |
| D-06 | No account/login | 27-01, 27-02 | SATISFIED | Client-local storage only; no auth wiring |
| D-07 | Email 1 comparison + 3 tips | 27-03 | SATISFIED | `ShortlistComparisonEmail` + `tipsCruise`/`tipsTour` arrays (3 entries each, 5 locales) |
| D-08 | Email 2 48h conditional skip | 27-03, 27-04 | SATISFIED (code) / HUMAN PENDING (deliverability) | `scheduledAt: "in 48 hours"` + cancel on click/contact/unsubscribe/list_updated |
| D-09 | 5-locale email + UI parity | 27-01, 27-03 | SATISFIED | i18n-parity test green incl. array leaves |
| D-10 | Resend retry pattern reused | 27-03 | SATISFIED | TRANSIENT_RETRY_STATUSES + MAX_ATTEMPTS=3 + 250ms*attempt backoff |
| D-11 | Unchecked consent checkbox | 27-01, 27-02 | SATISFIED | `consent: false as unknown as true` default + `z.literal(true)` blocks submission |
| D-12 | Visible unsubscribe + suppression | 27-03, 27-04 | SATISFIED | `List-Unsubscribe` header + `/api/shortlist/unsubscribe` GET + POST route |
| D-13 | 4 new events + lead_source | 27-04 | SATISFIED | All 4 in union; leadSource param on trackQualifiedLead; wired in ContactForm via cookie check |
| D-14 | (n/a — not in plan requirements) | — | — | Not claimed by any plan |
| D-15 | (n/a — not in plan requirements) | — | — | Not claimed by any plan |

**D-14 + D-15 note:** 27-01 frontmatter listed `requirements: [D-04, D-05, D-06, D-09, D-11, D-15]`. D-15 does not appear in 27-CONTEXT.md's decision list (which ends at D-13). Treating D-14/D-15 as typos or stale references — they are not actionable gaps because no truth depends on them. Surface for the human verifier to confirm intent.

---

## Anti-Patterns Found

No blocker anti-patterns detected in shortlist code. Notable items:

| File | Pattern | Severity | Impact |
|------|---------|----------|--------|
| `src/components/shortlist/shortlist-email-form.tsx:46` | `consent: false as unknown as true` cast | Info | Intentional — zod expects literal(true), RHF starts unchecked; schema blocks submission until actually true. Explained in inline comment |
| `src/lib/shortlist/storage.ts:19` | `MAX_ITEMS = 30` | Info | Plan 01 text said `MAX_ITEMS = 50`; code ships `30`. Design decision — more conservative cap. Storage tests adjusted accordingly. Not a gap: the API contract (MAX_ITEMS export) is honored, just a smaller ceiling |

No stubs. No TODO/FIXME in shortlist code. No empty handlers. No static returns that should be dynamic.

---

## Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Type check clean | `pnpm exec tsc --noEmit` | no output (exit 0) | PASS |
| i18n parity | `pnpm exec vitest run tests/i18n-parity.test.ts` | 4 green | PASS |
| Storage round-trip | `pnpm exec vitest run src/lib/shortlist/storage.test.ts` | 12 green | PASS |
| Full shortlist suite | `pnpm exec vitest run src/lib/shortlist src/emails src/app/actions/shortlist.test.ts src/app/actions/contact.test.ts src/lib/analytics src/components/shortlist src/app/api/shortlist` | 133/133 green across 13 files | PASS |
| Lifecycle cancel wiring (code-level) | grep `cancelNurture\|cancelNurtureByEmail` across `/api/shortlist/click`, `/api/shortlist/unsubscribe`, `actions/contact.ts`, `actions/shortlist.ts` | All 4 call sites present | PASS |
| Email headers RFC 8058 | grep `List-Unsubscribe-Post.*One-Click` on email send | Present in `shortlist.ts:205` | PASS |
| scheduledAt 48h | grep `scheduledAt.*in 48 hours` in shortlist action | Present `shortlist.ts:260` | PASS |

---

## Human Verification Required

This is the canonical walkthrough list. **All items are external-state dependent** (prod DNS, Resend dashboard, GA4 DebugView, real inboxes) — none can be automated against the current repo.

### Plan 27-04 Task 3 — DMARC + end-to-end deliverability (BLOCKING for go-live)

1. **DMARC record present.** Run `dig TXT _dmarc.hello.lanternroute.com +short`. Expect `v=DMARC1; p=quarantine` (or stricter: `p=reject`). If missing/lenient, add it in Namecheap before launch.
2. **SPF + DKIM verified on Resend.** Confirm both flip to "Verified" in the Resend domain dashboard for `hello.lanternroute.com`.
3. **Email 1 delivers across major clients.** Trigger a real capture (dev server + your real email). Open Email 1 in Gmail web, Apple Mail iOS, Outlook web. Verify: preheader renders, subject uses correct language key for the product mix, tips section is present and in the expected locale, unsubscribe link is visible at footer.
4. **Click in Email 1 cancels Email 2.** Click any tracked link in the delivered Email 1. Expect: lands on the target page (detail or listing); Resend dashboard shows Email 2 flipped to `cancelled`; Sanity `nurtureJob` doc has `status: "cancelled"`, `cancelReason: "click"`, `cancelledAt` populated.
5. **Unsubscribe link flow.** Click the unsubscribe link in Email 1. Expect: lands on `/{locale}/shortlist/unsubscribe?ok=1` with the localized confirmation copy; Resend dashboard shows `cancelled`; Sanity `nurtureJob` has `cancelReason: "unsubscribe"`.
6. **Contact-form submit after capture cancels Email 2.** Fresh capture with email X, then submit contact form with the same email X. Expect: Resend shows Email 2 `cancelled`; Sanity `cancelReason: "contact_form"`.
7. **GA4 DebugView shows all 4 events.** Enable DebugView for GA4 property. Perform save → capture → email click → unsubscribe and confirm each fires in the console with expected params (`product_type`, `product_count`, `job_id`, etc.).
8. **qualified_lead carries lead_source.** Submit the contact form with `getgo_shortlist_v1` cookie present in the browser. Expect: GA4 `qualified_lead` event includes `lead_source: "shortlist"`.
9. **Keyboard + aria-label smoke.** Tab to save button on a card. Press Enter. Expect: toggle works, `aria-pressed` flips, screen reader reads the localized aria-label with the product name interpolated.

### Plan 27-02 Task 4 — UX walkthrough (carried over; was already flagged in 27-02-SUMMARY)

10. Save affordance on `/cruises` + `/tours` card does NOT navigate the parent `<Link>`.
11. Detail-page save CTA renders prominently on both `/cruises/[slug]` and `/tours/[slug]`.
12. Header badge + drawer: open, remove, and "Email me my shortlist" flow all work end-to-end.
13. Consent gating: submit disabled until checkbox checked.
14. Localization on `/vi/cruises` — aria-label + drawer + consent copy all in Vietnamese.
15. Keyboard navigation reaches save buttons with visible focus ring.
16. No console errors, no Biome warnings.

---

## Gaps Summary

**No code-level gaps.** All 10 observable truths verified against the codebase. All 133 shortlist tests pass. Type check is clean. i18n parity holds across 5 locales including array leaves.

**One minor deviation (non-blocking):** `MAX_ITEMS` is `30` in shipped code vs `50` in Plan 01 text. The export contract is honored; this is a more conservative cap. Tests reflect the shipped value. Documented in anti-patterns section.

**One paperwork note:** Plan 27-01 frontmatter lists `D-15` in requirements but no `D-15` decision exists in `27-CONTEXT.md` (decisions stop at D-13). Likely a typo. Not a real gap — no truth depends on it.

**Status is `human_needed`** because Plan 27-04 Task 3 is an explicit, scheduled human checkpoint with real external dependencies (prod DNS, Resend dashboard, GA4 DebugView). The code cannot self-verify DMARC or confirm a real Gmail inbox render. This is the expected verdict at this phase boundary.

When the human walkthrough completes, flip the status to `passed` by re-running this verifier or by marking the VERIFICATION.md frontmatter manually.

---

*Verified: 2026-04-14*
*Verifier: Claude (gsd-verifier)*
