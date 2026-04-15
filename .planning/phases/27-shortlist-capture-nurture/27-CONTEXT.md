# Phase 27: Shortlist Capture & Nurture - Context

**Gathered:** 2026-04-13
**Status:** Ready for planning
**Origin:** Reframed from "Email Collection" via `/gsd-explore` (see `.planning/notes/phase-27-shortlist-capture.md`)

<domain>
## Phase Boundary

Ship a "save-your-shortlist" mechanism on cruise and tour listings (card + detail page)
so travelers in the 14-60 day research window can build a shortlist client-side, capture
their email on save/share action, and receive a two-email sequence via Resend: an
immediate comparison + decision-aid email, followed by a conditional 48hr "still deciding?"
nurture that skips if they've already re-engaged.

**In scope:** Save UI on ProductCard + detail pages, client-side shortlist state
(localStorage + 60-day cookie), email capture + consent UX, Resend 2-email sequence with
conditional follow-up, analytics wiring via `src/lib/analytics/events.ts`.

**Out of scope:** Trip-match quiz (deferred to post-launch — see
`.planning/seeds/trip-match-quiz-v2.md`), scoring algorithms, account/login,
Zoho CRM integration (v2 per REQUIREMENTS.md CRM-01/02).

</domain>

<decisions>
## Implementation Decisions

### Scope & Placement

- **D-01:** Shortlist applies to both **cruises and tours** in v1. `ProductCard` is shared,
  so UI cost is marginal. Email template handles both product shapes (cruise vs tour
  schema differs slightly — name, price, durationDays/durationNights, rating, regionId /
  cruiseArea, highlights).
- **D-02:** Save affordance renders in **two places**: (a) heart/bookmark icon on
  `ProductCard` (mobile-tappable, not hover-only — 60% mobile traffic), and (b) primary
  "Save to shortlist" CTA on product detail pages (cruise + tour). Two surfaces = higher
  save-rate.
- **D-03:** A "Your shortlist" viewer is reachable from the saved-items count (badge or
  sticky affordance). Viewer shows saved items, allows removal, and exposes the "Email me
  my shortlist" action that triggers the email-gate flow.

### Persistence & Gate UX

- **D-04:** Shortlist persists via **localStorage + 60-day first-party cookie**. Both
  updated on every save/remove. 60 days aligns with PROJECT.md's stated 14-60 day decision
  cycle upper bound. Cookie is first-party, necessary-functional — minimal GDPR surface
  (no tracking pixel behavior).
- **D-05:** **Soft email gate.** User saves freely without providing email. The email
  prompt is triggered by an explicit user action: "Email me my shortlist" or "Save
  shortlist" from the viewer. Lower capture rate than hard gate, but higher save volume
  and qualified-by-intent captures.
- **D-06:** No account/login flow — v1 per PROJECT.md "Out of Scope: User accounts /
  login". Shortlist state is purely client-local until email is provided.

### Email Content & Nurture

- **D-07:** **Email 1 (immediate)** = comparison cards (name, price, duration, rating,
  region/area, key highlights, deep link to detail page) + **decision-aid copy in the
  local-friend voice** — short "3 things to check before booking" style section tailored
  to the product type (cruise vs tour). Templated per product type, reusable, no per-send
  editorial work. Reply-to is a real team address (not `noreply@`).
- **D-08:** **Email 2 (48hr follow-up)** sends conditionally. **Skip if** any of:
  (a) user clicked any link in Email 1 (Resend click tracking),
  (b) user revisited site after Email 1 (detect via UTM'd link + a returning-visitor cookie
  check, or via `shortlist_email_click` event),
  (c) user submitted contact form since Email 1 (`qualified_lead` fired),
  (d) user unsubscribed.
  Otherwise send a short "still deciding?" nudge with team reply-to CTA for the 20%
  consultation funnel.
- **D-09:** Both emails render in all 5 locales (en, vi, zh, ko, ja) — locale captured at
  shortlist save time (from `next-intl` request locale) and passed through the Resend send.
- **D-10:** Reuse the established Resend integration pattern from
  `src/app/actions/contact.ts`: 3-attempt retry with backoff on transient HTTP statuses
  ({408, 409, 425, 429, 500, 502, 503, 504}), MX + disposable-domain check via
  `@emailcheck/email-validator-js` (fail-open on validator errors), spam heuristic via
  `isSpamSubmission` from `src/lib/contact-inquiry`.

### Consent & Analytics

- **D-11:** **Single unchecked consent checkbox** at email entry: "I agree to receive my
  saved shortlist and a follow-up email. Unsubscribe anytime." with a link to `/privacy`.
  Satisfies GDPR Art. 3(2) extraterritorial applicability (site markets to EU-resident
  travelers), Singapore PDPA, and Vietnam PDPD 2023 with a single consent posture. Not
  double opt-in — not legally required, and ~30% capture loss is not worth the
  deliverability gain at this scale.
- **D-12:** Every email includes a visible unsubscribe link. Resend's `list-unsubscribe`
  header is included automatically when the Resend API is used with a valid `from` domain
  and `to` address. Unsubscribe URL deletes the email from any active nurture queue and
  marks it as suppressed going forward.
- **D-13:** **Analytics model — `qualified_lead` stays contact-form-purist.** The Phase 26
  rule "one conversion = one real inquiry" holds. Shortlist capture is NOT a GA4
  conversion. New events added to `src/lib/analytics/events.ts`:
  - `shortlist_save` — fires on add/remove (with `action: "add" | "remove"`, `product_type`, `product_slug`)
  - `shortlist_capture` — fires on email submit success (with `product_count`, `locale`)
  - `shortlist_email_click` — fires when user clicks a link from a shortlist email (via UTM landing detection)
  - `shortlist_unsubscribe` — fires on unsub action
  When a user who previously fired `shortlist_capture` later submits the contact form, the
  `qualified_lead` event gets a `lead_source: "shortlist"` param for attribution.

### Claude's Discretion

- Exact icon for the save affordance (heart vs bookmark vs outline star) — pick one that
  matches the existing `lucide-react` set and `DESIGN.md` aesthetic (editorial/organic).
- Shortlist viewer UI surface — sticky mini-badge with count + slide-out drawer, vs
  dedicated `/shortlist` route. Pick whichever integrates cleaner with the existing
  `sticky-mobile-cta` / `inquiry-sidebar` patterns.
- Exact copy of the decision-aid section in Email 1 (local-friend voice, ≤3 short tips
  per product type).
- Precise cookie name, path, domain attributes — use something non-fingerprint-y like
  `getgo_shortlist_v1`, `SameSite=Lax`, first-party.
- Email template engine — React Email component rendered server-side vs raw HTML string
  templates. Go with whatever ships fastest without introducing a new dependency if
  possible.

### Folded Todos

None matched Phase 27 from `gsd-tools todo match-phase 27`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase exploration trail
- `.planning/notes/phase-27-shortlist-capture.md` — full reframe reasoning chain
  (why "Email Collection" framing was dropped, why quiz was rejected for v1, why
  save-your-shortlist won)
- `.planning/seeds/trip-match-quiz-v2.md` — post-launch quiz idea (do NOT pull into scope)
- `.planning/research/questions.md` — original 5 open questions now resolved in this file
- `.planning/ROADMAP.md` § Phase 27 — the scoped phase entry

### Resend integration pattern (copy the shape)
- `src/app/actions/contact.ts` — reference implementation for Resend sends:
  3-retry with backoff, transient-status set, fail-open email validator,
  spam heuristic, structured `success | error` return type
- `src/lib/contact-inquiry.ts` — `buildInquiryEmail`, `getInquiryRecipients`,
  `isSpamSubmission` — reusable helpers
- `src/lib/schemas/contact.ts` — zod schema pattern for form validation

### Email validation & spam
- Package `@emailcheck/email-validator-js` — already in deps, used for MX +
  disposable check, fail-open on DNS errors

### Analytics wiring
- `src/lib/analytics/events.ts` — events library; extend with the 4 new events
  listed in D-13
- `src/lib/analytics/attribution.ts` — UTM first/last-touch capture; shortlist
  emails must land on UTM'd URLs for `shortlist_email_click` attribution
- `.planning/phases/26-analytics-tracking/26-CONTEXT.md` — Phase 26's
  "one conversion = one real inquiry" rule (D-13 here preserves that)

### UI integration points
- `src/components/shared/product-card.tsx` — shared cruise+tour card; add save
  affordance here once, not in cruise/tour-specific components
- `src/components/shared/sticky-mobile-cta.tsx` — existing sticky pattern to
  reference for shortlist count / viewer surface
- `src/components/shared/inquiry-sidebar.tsx` — detail-page CTA surface pattern

### i18n
- `messages/{en,vi,zh,ko,ja}.json` — translation keys needed for save UI,
  consent copy, email templates
- `src/i18n/request.ts` — locale resolution for email sends

### Privacy & compliance
- `src/app/[locale]/(site)/privacy/page.tsx` — existing privacy page; consent
  checkbox links here
- REQUIREMENTS.md § BOOK-05 — "Privacy policy page (required before forms go
  live, GDPR)" — satisfied (page exists), but content may need a shortlist
  section if we want to be explicit about the nurture emails

### Project constraints
- `CLAUDE.md` — stack conventions, i18n patterns, "Ha Long" / "travelers" copy
  rules
- `docs/DESIGN.md` — editorial/organic aesthetic, low-pressure CTAs, anti-AI-slop
  checklist (watch for gradient text, glassmorphism, cards-in-cards)
- `.planning/PROJECT.md` § Constraints — 5 locales mandatory, mobile-first
  (44px touch targets), light mode only, WCAG 2.1 AA baseline
- `.planning/REQUIREMENTS.md` § v2 CRM-01/02 — Zoho CRM integration is v2; do
  NOT wire shortlist captures into Zoho in this phase (out of scope)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- `ProductCard` (`src/components/shared/product-card.tsx`) — single card component used
  by both cruise and tour grids. Accepts `ProductCardData` with `name, slug, imageUrl,
  lqip, durationDays, price, rating, reviewCount, description, badge, bestFor,
  regionId, cruiseArea`. Save affordance goes here once.
- `sendInquiryWithResend` shape in `src/app/actions/contact.ts` — the canonical Resend
  integration. Copy its retry/transient-status/error-shape pattern verbatim for the
  shortlist send.
- `@emailcheck/email-validator-js` — already installed; use for the same MX +
  disposable-domain check, fail-open on DNS errors.
- `isSpamSubmission` helper (`src/lib/contact-inquiry.ts`) — run the same spam heuristic
  on shortlist email submissions.
- `src/lib/analytics/events.ts` — tracker functions pattern; extend with 4 new trackers.
- `sticky-mobile-cta.tsx` — existing sticky pattern for a potential shortlist badge.
- `@portabletext/react` — if email copy is stored in Sanity for editorial flexibility
  (optional, can start with hardcoded strings in `messages/{locale}.json`).

### Established Patterns

- **Server actions for mutations** (`src/app/actions/*.ts`) — shortlist-email send
  should follow the server-action pattern, not a new API route.
- **Discriminated-union return types** — `{ success: true, ... } | { success: false,
  error: "..." }`. Match the contact action's shape.
- **Spam + validation layered** — spam check first (returns `success: true, delivered:
  false, ignoredAsSpam: true`), then email validation (hard-fail on invalid), then
  Resend send.
- **i18n for all user-facing copy** — `getTranslations` server-side, `useTranslations`
  client-side. All email content keys live under a new `shortlist` namespace in
  `messages/*.json`.
- **Analytics firing** — call tracker functions directly from the relevant UI event
  handler (same pattern as `trackCtaClick` calls in existing components).
- **Navigation via `@/i18n/navigation`** — never `next/link` or `next/navigation`.

### Integration Points

- `ProductCard` is the single point-of-injection for the save button across cruise + tour
  grids and related-products sections.
- Cruise detail: `src/app/[locale]/(site)/cruises/[slug]/page.tsx` — add save CTA.
- Tour detail: `src/app/[locale]/(site)/tours/[slug]/page.tsx` — add save CTA.
- Header / layout: `src/components/layout/header.tsx` or a new floating surface — add a
  shortlist count/viewer affordance visible from any page.
- `src/app/actions/` — new `shortlist.ts` server action for email capture + send.
- `src/lib/schemas/` — new `shortlist.ts` zod schema for payload validation.
- Cookie: set/read via Next 16 server actions (`cookies()` from `next/headers`).
- Scheduling Email 2: needs a decision during planning — Resend doesn't natively schedule
  delayed sends. Options: (a) external cron (Vercel Cron) runs every ~hour and processes a
  queue table in Sanity or a lightweight store, (b) use Resend's Batch Scheduled API if
  available, (c) defer Email 2 to a simple server-side setTimeout + persistent state.
  Flag for research phase.

</code_context>

<specifics>
## Specific Ideas

- Copy tone: channel the "knowledgeable local friend" voice from DESIGN.md. "Here's what
  you saved, and a few things we'd check before booking." NOT "Thanks for subscribing!"
  or "Exclusive offers inside."
- No fake urgency, no "last chance" copy in Email 2. The 48hr nudge is "we're here if you
  want to think out loud" — low pressure matches the brand.
- Reply-to should resolve to the operational team inbox used for contact-form replies
  (`getInquiryRecipients` from `src/lib/contact-inquiry.ts`). Do not create a new
  noreply-style sender.
- Consent checkbox copy: one sentence, no hedging. "I agree to receive my saved shortlist
  and a follow-up email. Unsubscribe anytime." + link to `/privacy`.
- Shortlist viewer entry point should feel like the "bookmark" metaphor common in travel
  research — small count badge, tappable, opens a drawer/sheet showing saved items with
  remove + "email me my shortlist" CTA.
- Prefer a mini React Email component over raw HTML string concatenation if adding the
  dep is cheap; otherwise templated strings in the locale files.

</specifics>

<deferred>
## Deferred Ideas

- **Trip-match quiz** — full decision-engine scoring driven by user input. Seed at
  `.planning/seeds/trip-match-quiz-v2.md`. Trigger: post-launch schema audit + 3-4 week
  investment window.
- **Zoho CRM push of shortlist captures** — REQUIREMENTS.md CRM-01/02 is v2. Do not
  wire this phase into Zoho.
- **"Price drop" watch on saved items** — interesting extension but needs pricing data
  that changes (currently static). Defer.
- **Shared shortlist / send to friend** — nice-to-have but multiplies UX and email
  surface. Out of v1.
- **Persistence across devices** — requires account system. Out of scope.
- **Email template design system (branded HTML)** — Phase 27 ships functional templates
  in the local-friend voice; a designed email template system (typography, brand colors,
  imagery) can be a follow-up quality pass if capture volume justifies the investment.

### Reviewed Todos (not folded)

None — `gsd-tools todo match-phase 27` returned zero matches.

</deferred>

---

*Phase: 27-shortlist-capture-nurture*
*Context gathered: 2026-04-13*
