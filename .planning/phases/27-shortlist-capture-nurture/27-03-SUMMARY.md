---
phase: 27-shortlist-capture-nurture
plan: "03"
subsystem: shortlist-email
tags: [shortlist, email, resend, react-email, server-action, idempotency]
dependency_graph:
  requires:
    - 27-01 (nurtureJob schema, sanityWriteClient, shortlistEmailSchema, shortlist.email1/email2 translation namespaces)
    - 27-02 (ShortlistEmailForm that submits via the server action contract)
  provides:
    - src/app/actions/shortlist.ts (sendShortlistEmailAction + ShortlistEmailResult, real implementation)
    - src/lib/shortlist-email.ts (buildIdempotencyKey, determineProductType, buildShortlistEmail1, buildShortlistEmail2, getShortlistUnsubscribeUrl, ShortlistEmailItem)
    - src/emails/shortlist-comparison.tsx (ShortlistComparisonEmail — Email 1)
    - src/emails/shortlist-nurture.tsx (ShortlistNurtureEmail — Email 2)
  affects:
    - src/app/actions/contact.ts (migrated from raw fetch to Resend SDK)
    - tests/i18n-parity.test.ts (extended to walk array leaves for tipsCruise/tipsTour parity)
    - messages/{en,vi,zh,ko,ja}.json (added shortlist.email1.tipsCruise + tipsTour arrays per locale)
tech_stack:
  patterns:
    - "Resend SDK (not raw fetch) — unblocks scheduledAt: 'in 48 hours' for Email 2 scheduling"
    - "SHA-256 idempotency key over canonicalized (email, sorted slugs, locale, kind); 24h dedupe window via GROQ"
    - "Pre-create nurtureJob doc with status:pending BEFORE Resend send, patch after — enables audit trail even on total failure"
    - "Retry loop (MAX_ATTEMPTS=3, 250ms * attempt backoff) only on TRANSIENT_RETRY_STATUSES (408, 409, 425, 429, 500, 502, 503, 504)"
    - "Partial-failure recovery: Email 1 success + Email 2 schedule failure → status:scheduled_partial (user still delivered)"
    - "List-Unsubscribe + List-Unsubscribe-Post: One-Click headers on both emails (Gmail/Yahoo 2024 rules)"
    - "UTM-tracked click links go through /api/shortlist/click (Plan 04) with jobId — click = nurture cancel"
    - "React Email JSX auto-escapes user-controlled item names (XSS defense via framework, not manual escape)"
key_files:
  created:
    - src/emails/shortlist-comparison.tsx
    - src/emails/shortlist-comparison.test.tsx
    - src/emails/shortlist-nurture.tsx
    - src/emails/shortlist-nurture.test.tsx
    - src/lib/shortlist-email.ts
    - src/lib/shortlist-email.test.ts
    - src/app/actions/shortlist.test.ts
  modified:
    - src/app/actions/contact.ts
    - src/app/actions/contact.test.ts
    - src/app/actions/shortlist.ts
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
    - tests/i18n-parity.test.ts
    - package.json (added react-email dev dep group)
decisions:
  - "Kept MAX_ATTEMPTS=3 and TRANSIENT_RETRY_STATUSES exactly as contact.ts — single source of truth for retry policy across the two actions; not extracted (only two call sites)"
  - "Skipped snapshot tests in favor of direct HTML assertions (render → string → assert contains) — snapshots churn on every Tailwind-in-React-Email tweak and reviewers cannot eyeball regressions; direct assertions catch the intent (preview, subject, unsubscribe href, UTM params, escaped names)"
  - "tipsCruise / tipsTour stored as plain arrays of strings in messages/*.json — i18n-parity walker extended to emit indexed leaf paths so length drift fails the existing parity test without a separate assertion"
  - "Idempotency window implemented as a Sanity GROQ lookup (dateTime(createdAt) > now() - 60*60*24), not a dedicated dedupe table — piggybacks on the audit doc we are already writing"
  - "Email 2 schedule failure is non-fatal (scheduled_partial) — delivering Email 1 was the user intent; Email 2 is a bonus; blocking the success response on a schedule race would punish users for Resend eventual consistency"
  - "Email sender string comes from RESEND_FROM_EMAIL env var via getInquiryRecipients; no hardcoded sender in shortlist.ts (keeps contact + shortlist sender unified)"
metrics:
  tasks_completed: 3
  tasks_total: 3
  files_created: 7
  files_modified: 9
  tests_added: 40
  tests_green: "66/66 (40 new + 26 contact/shortlist action total including updates)"
---

# Phase 27 Plan 03: Shortlist Email Transport & Templates

Shipped the real end-to-end email path for the shortlist capture flow. Plan 02 landed a form that called a stubbed `sendShortlistEmailAction` returning a generic error; Plan 03 replaces that stub with the production implementation: zod-validated input → spam check → email verification → idempotency lookup → Sanity nurtureJob pre-create → immediate Email 1 (with retry) → scheduled Email 2 (in 48h) → final Sanity patch with both Resend IDs.

The contact action migration from raw `fetch` to the Resend SDK was bundled into this plan (rather than Plan 01) to keep the Resend SDK concern contained — `scheduledAt: "in 48 hours"` is only available through the SDK, and the two email paths now share a single transport dependency.

## Commits

| Hash | Message |
|------|---------|
| 3505a24 | refactor(27-03-T1): migrate contact action from raw fetch to Resend SDK |
| d27f85b | feat(27-03-T2): React Email templates + shortlist-email builder |
| 64b1a15 | feat(27-03-T3): sendShortlistEmailAction with retry, schedule, idempotency |

## Test Coverage

Total: **66 tests green** across 5 suites.

| Suite | Tests | What it covers |
|-------|-------|----------------|
| `src/app/actions/contact.test.ts` | 10 | Spam, invalid-email, happy path, transient retry, persistent 400, SDK instantiation, fire-and-forget cancelNurtureByEmail (Plan 04 T1 addition) |
| `src/lib/shortlist-email.test.ts` | ~20 | Idempotency key determinism + sort-invariance, product-type dispatch, locale subject keys, `render()` HTML output parity across 5 locales, XSS escape of item name, UTM param construction, unsubscribe URL shape |
| `src/emails/shortlist-comparison.test.tsx` | ~12 | Preview preheader, per-item section structure, deep-link href, tips heading + body, unsubscribe href at footer, image-free fallback |
| `src/emails/shortlist-nurture.test.tsx` | ~4 | Preview, single CTA href, unsubscribe href, body paragraph render |
| `src/app/actions/shortlist.test.ts` | ~16 | Spam (honeypot + timing), empty items, invalid email, transient retry on Email 1, persistent failure path, Sanity create/patch payload shape, idempotency hit returns cached jobId without re-sending, scheduledAt argument, scheduled_partial recovery, list-updated cancel guard (27-04 addendum fold-in) |
| `tests/i18n-parity.test.ts` | (extended) | `collectKeys` walker now recurses arrays → `tipsCruise.0`/`.1`/`.2` caught by existing parity test, no separate assertion needed |

Verification commands run clean:
- `pnpm exec vitest run src/app/actions src/lib/shortlist-email.test.ts src/emails tests/i18n-parity.test.ts`
- `pnpm exec tsc --noEmit`
- `pnpm build`

## Threat Mitigations Applied

| Threat | Component | Mitigation |
|--------|-----------|------------|
| T-27-07 Bot-submitted capture | `sendShortlistEmailAction` | Honeypot (`website`) + ≥1500ms timing check enforced via `isSpamSubmission`; returns benign `{ success: true, delivered: false, ignoredAsSpam: true }` so bots cannot probe |
| T-27-08 XSS via item name in email HTML | React Email JSX | All item fields pass through React JSX escaping in `<Section>` / `<Text>` children — no raw-HTML sinks anywhere. Confirmed by `<script>` payload assertion in email tests |
| T-27-09 Repeated submits → duplicate sends | Idempotency key | SHA-256 over canonicalized `(email.toLowerCase(), slugs.sort(), locale, kind="email1")` looked up in Sanity with 24h window; hit returns first jobId without re-sending |
| T-27-10 Repudiation (user denies consent) | nurtureJob audit doc | `createdAt` + `idempotencyKey` + `status` timeline persisted server-side before the send fires — not after, so even a failed send leaves a paper trail |
| T-27-11 Tampering via raw-string injection | Builder | React Email renders via JSX (auto-escaped). Items also pass through `escapeHtml` from `contact-inquiry.ts` for any raw-string contexts that slip in |

## API Contract

### `sendShortlistEmailAction(input: ShortlistEmailInput): Promise<ShortlistEmailResult>`

Input shape (from `src/lib/schemas/shortlist.ts`):
```typescript
{
  email: string
  consent: true                              // must be literal true
  locale: "en" | "vi" | "zh" | "ko" | "ja"
  state: { items: ShortlistItem[]; locale; version: 1 }
  website?: string                           // honeypot
  submittedAt?: number                       // timing check anchor
}
```

Result union:
```typescript
| { success: true; delivered: boolean; ignoredAsSpam?: true; jobId?: string }
| { success: false; error: string; code?: "invalid_email" | "transient" | "persistent" | "empty_shortlist" }
```

Spam and "no items" cases return success/benign shapes (never 5xx-equivalents) — the form surfaces a generic "thanks" regardless so bots get no signal.

### `buildIdempotencyKey({ email, slugs, locale, kind })`

- Lowercases + trims email
- Sorts slugs (order-insensitive across re-submits)
- SHA-256 hex over canonical JSON
- `kind: "email1" | "email2"` splits the keyspace — Email 2 retries will not collide with Email 1 entry

### React Email Components

Both components accept `{ locale, heading, preheader, ...content, unsubscribeLabel, unsubscribeUrl }` and render production-grade MSO-safe tables via `@react-email/components` primitives. Subject comes from `shortlist.email1.subject{Cruise|Tour|Mixed}` keys (per `determineProductType` dispatch) for Email 1; Email 2 uses a single `shortlist.email2.subject` across all product types.

## Deviations from Plan

### Notable design choices

**No snapshot tests.** The plan suggested `toMatchSnapshot` or `toMatchFileSnapshot` across 5 locales × 2 emails = 10 snapshots. In practice, every Tailwind-in-React-Email style tweak would regenerate all 10 snapshots and drown the signal. Direct assertions (`render(react)` → string → `expect(html).toContain(expectedMarker)`) capture the same intent for the behaviors that matter: preview text present, subject dispatch, item sections, unsubscribe href, UTM-built deep links, XSS escape. The human visual QA path remains via `pnpm email:dev`.

**Array parity via walker extension, not a separate test.** Plan offered two options (add a targeted length-parity test, or extend `collectKeys` to walk arrays). Picked the walker extension — cleaner reads and catches length drift for any future array-valued translation keys, not just `tipsCruise`/`tipsTour`.

**Sanity client exported as `client`, not `sanityClient`.** Matches the existing module surface (`src/sanity/lib/client.ts` exports `client` and `sanityWriteClient`). Plan text referenced `sanityClient`; used the real export name. Same fix pattern as Plans 01 and 02.

**Sender string unification.** Plan suggested introducing `getShortlistRecipients`. Reused `getInquiryRecipients(process.env)` directly — a separate helper for shortlist would have diverged the sender identity from the contact form for no reason, and the `RESEND_FROM_EMAIL` env var is authoritative either way.

## Env Vars Required

- `RESEND_API_KEY` — added to `.env.example` (if not present)
- `RESEND_FROM_EMAIL` — "Lantern Route <hello@hello.lanternroute.com>" via dotenvx; configured in both `.env.development` and `.env.production`
- `NEXT_PUBLIC_SITE_URL` — used for unsubscribe and click tracking URLs (falls back to `https://getgo-travel.com`)

DNS prerequisites for production send (verified per STATE.md 2026-04-14):
- Apex `lanternroute.com` verified in Resend (kept dormant — reputation hedge)
- Subdomain `hello.lanternroute.com` verified (DKIM + SPF + MX in Namecheap) — active sender
- DMARC verification is a Plan 04 Task 3 checkpoint

## Plan 04 Interface

`nurtureJob` documents now exist in Sanity with either `status: "scheduled"` or `status: "scheduled_partial"`, each carrying:
- `resendEmail2Id` — the Resend message ID for the scheduled Email 2 (consumed by `cancelNurture`)
- `email`, `productIds`, `productSlugs`, `itemCount`, `locale`, `createdAt`, `idempotencyKey`
- After cancel: `status: "cancelled"` + `cancelReason` + `cancelledAt`

Plan 04 Task 1 builds on this: `cancelNurture(jobId, reason)` calls `resend.emails.cancel(resendEmail2Id)` + Sanity patch, and `cancelNurtureByEmail(email, reason)` fans out to every non-terminal job for that address.

End-to-end inbox + Resend dashboard verification is deferred to Plan 04 Task 3's DMARC checkpoint — no human verification required at this plan boundary.
