# External Integrations

**Analysis Date:** 2026-04-30

> Every external dependency the runtime touches. Scope: `src/` only — content/AI scripts in `scripts/` are out of scope (see "Scripts-only" section at the bottom).

## Sanity (CMS)

- **What it does:** Source of truth for all content — cruises, tours, blog posts, team members, testimonials, external reviews, nurture jobs, site settings. Per-locale translation child documents joined via `coalesce()` GROQ pattern.
- **SDK:** `next-sanity@^12.3.0` + `sanity@^5.22.0` (Studio devDep)
- **Files:**
  - Client: `src/sanity/lib/client.ts` — exports `client` (CDN-enabled, conditional on env) and `sanityWriteClient` (token-gated, `useCdn: false`, perspective `published`)
  - Fetch wrapper: `src/sanity/lib/fetch.ts` — `sanityFetch<T>()` with draft-mode detection and revalidation tags
  - Image helper: `src/sanity/lib/image.ts` — `urlFor()` via `@sanity/image-url`
  - Queries: `src/sanity/lib/queries.ts`
  - Schemas: `src/sanity/schemas/*.ts`
  - Studio mount: `/studio` route via `sanity.config.ts` (structure tool + vision plugin + `@sanity/locale-vi-vn`)
  - Webhook revalidation: `src/app/api/revalidate/`
  - Draft mode: `src/app/api/draft/`, `src/app/api/disable-draft/`
- **Env consumed:** `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`, `SANITY_API_TOKEN`, `SANITY_PREVIEW_SECRET`, `SANITY_REVALIDATE_SECRET`
- **Cache tags:** `cruise`, `tour`, `blogPost`, `siteSettings`, `teamMember`, `testimonial`
- **Failure mode:** When `projectId` is missing the client is `null`; consumers null-check (`if (!client || ids.length === 0) return []`). Read failures bubble up as fetch errors caught by Sentry via `onRequestError`.
- **Notes:** Staging dataset is currently the production dataset (see memory `project_sanity_dataset`). Run `pnpm typegen` after schema or query changes.

## Resend (Transactional Email)

- **What it does:** Sends contact-form inquiries and shortlist nurture emails (Email 1 immediate, Email 2 delayed). Templates rendered with React Email.
- **SDK:** `resend@^6.12.2`, `@react-email/components@^1.0.12`, `@react-email/render@^2.0.7`
- **Files:**
  - Templates: `src/emails/` (rendered server-side via `render()`)
  - Shortlist email builders: `src/lib/shortlist-email.ts` — `buildShortlistEmail1`, `buildShortlistEmail2`, `buildIdempotencyKey`, `getShortlistRecipients`, `getShortlistUnsubscribeUrl`
  - Send action: `src/app/actions/shortlist.ts` — instantiates `new Resend(process.env.RESEND_API_KEY)`, retries on transient statuses (408/409/425/429/5xx), 24h idempotency window keyed on email + sorted slug set + locale + kind
  - Contact-form spam guard: `src/lib/contact-inquiry.ts` — honeypot `website` field + `<1500ms` submission age rejection
  - Email validation: `@emailcheck/email-validator-js@^3.4.3` (MX + disposable, fail-open on DNS errors)
  - Dev preview: `pnpm email:dev` --> `email dev --dir src/emails`
- **Env consumed:** `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (default `hello@send.getgotravel.com.vn`), `RESEND_FROM_NAME` (default `GetGo Travel`), `CONTACT_TO_EMAIL` (default `hello@getgotravel.com.vn`, used as `replyTo`)
- **Domains:** Both apex (`getgotravel.com.vn`) and `hello.lanternroute.com` verified in Resend; production sends from the subdomain (memory `project_resend_domain`, `project_email_setup`).
- **Failure mode:** Returns `{ success: false, error, code: "transient"|"persistent"|"invalid_email" }`. Transient retries up to 3 attempts with linear backoff. Persistent failures surface to the user.

## Sentry (Error Tracking + Tracing + Logs)

- **What it does:** Server, edge, and client error capture; performance tracing; session replay; structured log ingestion.
- **SDK:** `@sentry/nextjs@^10.50.0`
- **Files:**
  - `instrumentation.ts` — Next.js instrumentation hook; dispatches by `NEXT_RUNTIME` and exports `onRequestError = Sentry.captureRequestError` for App Router server-side capture
  - `instrumentation-client.ts` — browser init, exports `onRouterTransitionStart` for nav spans; replay integration on
  - `sentry.server.config.ts` — Node runtime, `tracesSampleRate: 0.1` prod / `1.0` dev, `sendDefaultPii: true`, `includeLocalVariables: true`, `enableLogs: true`, ignores `NEXT_NOT_FOUND` / `NEXT_REDIRECT`
  - `sentry.edge.config.ts` — edge runtime (proxy/middleware), minimal config
  - `next.config.ts` — wrapped via `withSentryConfig`, options: `tunnelRoute: "/monitoring"` (dodges ad blockers), `widenClientFileUpload: true`, `hideSourceMaps: true`, source-map upload only when `SENTRY_AUTH_TOKEN` is set (Vercel CI)
- **Env consumed:** `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN`, `VERCEL_ENV`, `VERCEL_GIT_COMMIT_SHA`, `NEXT_PUBLIC_VERCEL_ENV`, `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA`
- **Browser session replay:** `replaysSessionSampleRate: 0.1` prod, `replaysOnErrorSampleRate: 1.0`. Sentry masks text + inputs by default.
- **Failure mode:** When DSN is unset, `Sentry.init` is skipped — app continues silently. CSP allows `https://*.sentry.io`, `https://*.ingest.sentry.io`, `https://*.ingest.us.sentry.io`, `https://*.ingest.de.sentry.io`.

## Upstash Redis (Rate Limiting)

- **What it does:** Cross-region sliding-window rate limiting for form submissions and API routes.
- **SDK:** `@upstash/ratelimit@^2.0.8` + `@upstash/redis@^1.37.0`
- **File:** `src/lib/rate-limit.ts` — exports `checkRateLimit(key, { limit, windowMs })` and `resetRateLimitStore()` (test helper)
- **Env consumed:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- **Storage prefix:** `rl:getgo`
- **Failure mode:**
  - When env vars are absent: silently falls back to an **in-memory `Map`** (per-instance, best-effort). Acceptable for local dev.
  - When Redis is configured but the call throws: **fails closed** — returns `{ allowed: false }` and `console.error`s. Sentry picks the log up. Rationale: an outage that silently permits abuse is worse than denying a few legitimate users.

## Twenty CRM (Shortlist Nurture State)

- **What it does:** Stores Person records and nurture state for travelers who saved a shortlist. The shortlist email flow writes `pendingResendEmail2Id`, `lastShortlistIdempotencyKey`, and `lastShortlistAt` directly to Twenty via GraphQL. Notes attach the shortlist payload to each Person.
- **SDK:** None — raw `fetch` to `/graphql`
- **Files:**
  - Client: `src/lib/twenty/client.ts` — `twentyGraphQL<T>(query, variables, options)` with 8s default timeout, throws `TwentyError` (status, GraphQL errors, `conflictingRecordId` extracted from BAD_USER_INPUT for race-safe upsert)
  - Person + Note operations: `src/lib/twenty/person.ts` — `findPersonByEmail`, `findPersonById`, `getOrCreatePersonForShortlist` (race-safe via `conflictingRecordId`), `updatePersonShortlistState`, `clearPersonShortlistCancellation`, `createShortlistNote` (creates Note then NoteTarget)
  - Caller: `src/app/actions/shortlist.ts`
- **Env consumed:** `TWENTY_API_URL` (e.g. `https://crm.getgotravel.com.vn`), `TWENTY_API_TOKEN` (workspace API key from Twenty Settings --> APIs & Webhooks)
- **Auth:** `Authorization: Bearer ${TWENTY_API_TOKEN}`
- **Hosting:** Self-hosted on Hostinger VPS via Dokploy at `crm.getgotravel.com.vn`
- **Failure mode:** Throws `TwentyError`; the shortlist action catches and returns `{ success: false, error, code: "transient"|"persistent" }`. The race-safe upsert pattern means create-after-find collisions resolve to the winner without a redundant query.

## Chatwoot (Inbox / Contact Form Webhook)

- **What it does:** Public contact form submissions are mirrored into the Chatwoot inbox so agents see them in their normal queue. Conversations are opened on a dedicated inbox; the visitor's message is posted as `incoming` so it appears as if they sent it.
- **SDK:** None — raw REST via `fetch`
- **File:** `src/lib/chatwoot.ts` — `submitContactToChatwoot(data, env)`, retries on 408/409/425/429/5xx up to 3 attempts, distinguishes "create contact 422 -> filter by email" path for idempotency
- **Env consumed:** `CHATWOOT_BASE_URL`, `CHATWOOT_ACCOUNT_ID`, `CHATWOOT_INBOX_ID`, `CHATWOOT_API_TOKEN`
- **Auth header:** `api_access_token: <token>`
- **Endpoints used:**
  - `POST /api/v1/accounts/:account_id/contacts` — create contact (handles 422 collision via `/contacts/filter`)
  - `POST /api/v1/accounts/:account_id/contacts/:id/contactable_inboxes` — attach contact to inbox if missing
  - `POST /api/v1/accounts/:account_id/conversations` — open conversation
  - `POST /api/v1/accounts/:account_id/conversations/:id/messages` — post visitor message as `incoming`
- **Hosting:** Self-hosted on Hostinger VPS via Dokploy at `chat.getgotravel.com.vn`
- **Failure mode:** Returns `{ ok: false, reason: "missing_config" | "delivery_failed" }`. Missing config is a soft failure (caller decides what to do); delivery failure logs to console / Sentry.

## n8n (Workflow Automation Webhooks)

- **What it does:** Vercel POSTs walk-in lead payloads to n8n; n8n forwards to Twenty (creates Person, sends notification email, etc.). Keeps multi-step orchestration out of the Next.js app.
- **SDK:** None — raw `fetch`
- **Files:**
  - Wire contract: `src/lib/n8n-contracts.ts` — exports `walkinWebhookPayloadSchema` (zod) and constants `CONTACT_CHANNELS`, `INTEREST_VALUES`, `LEAD_SOURCE_VALUES`. Single source of truth — n8n consumes the JSON Schema.
  - Schema export: `scripts/print-n8n-schema.ts` (run via `pnpm gen:n8n-schemas`, also wired as `prebuild`)
  - JSON Schema artifact: `n8n-schemas/walk-in.schema.json` (committed; n8n fetches via raw GitHub URL)
  - Caller: `src/app/actions/walk-in.ts` — 7s timeout via `AbortController`, signs request with `X-Walkin-Secret: <secret>` header
- **Env consumed:** `N8N_WALKIN_WEBHOOK_URL`, `N8N_WALKIN_SECRET`
- **Hosting:** Self-hosted on Hostinger VPS via Dokploy at `n8n.getgotravel.com.vn`
- **Auth:** Shared secret in `X-Walkin-Secret` header (n8n workflow validates)
- **Failure mode:** Action returns `{ success: false, error: "crm_not_configured" }` when env missing; logs and returns failure on non-2xx response or timeout. Preview deploys (`VERCEL_ENV === "preview"`) hard-block the action with `unauthorized`.

## Auth.js v5 (Staff Portal)

- **What it does:** Google-only sign-in for `/staff/*` routes (e.g. `/staff/walk-in` for logging in-person leads). Locks signin to the `getgotravel.com.vn` Workspace domain.
- **SDK:** `next-auth@5.0.0-beta.31`
- **Files:**
  - Config: `src/auth.ts` — exports `handlers`, `auth`, `signIn`, `signOut`. Provider: Google with `authorization.params.hd = "getgotravel.com.vn"` and `prompt: "select_account"`. `signIn` callback enforces domain match server-side.
  - Domain primitive: `src/lib/staff-auth.ts` — `isAllowedWorkspaceEmail(email)`, `STAFF_ALLOWED_DOMAIN`. Tested in `src/lib/staff-auth.test.ts` (rejects subdomain spoofs and suffix spoofs).
  - Route handler: `src/app/api/auth/[...nextauth]/route.ts`
  - Sign-in page: `src/app/staff/signin/page.tsx`
  - Layout gate: `src/app/staff/layout.tsx`
- **Env consumed:** `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` (NextAuth v5 conventions)
- **Failure mode:** Server-side `signIn` callback rejects non-`@getgotravel.com.vn` emails; the Google `hd` hint is treated as a UX hint only, not a security guarantee.

## Google Analytics 4

- **What it does:** Page-view tracking and custom event analytics (`add_to_shortlist`, `remove_from_shortlist`, contact form events, etc.).
- **Files:**
  - Script tag: `src/components/layout/analytics.tsx` — injects `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  - Provider: `src/components/layout/analytics-provider.tsx`
  - Event helpers: `src/lib/analytics/events.ts` — `window.gtag(...)` wrappers, no-op when `gtag` is unavailable
  - Attribution capture: `src/lib/analytics/attribution.ts` — UTM parameter persistence
- **Env consumed:** `NEXT_PUBLIC_GA_MEASUREMENT_ID`
- **CSP:** `script-src` allows `https://www.googletagmanager.com` and `https://www.google-analytics.com`; `img-src` and `connect-src` allow GA endpoints
- **Failure mode:** When `NEXT_PUBLIC_GA_MEASUREMENT_ID` is unset the script tag isn't rendered. Event helpers no-op when `window.gtag` is undefined.

## Vercel Analytics + Speed Insights

- **What it does:** First-party page-view tracking and Core Web Vitals monitoring.
- **SDK:** `@vercel/analytics@^2.0.1`, `@vercel/speed-insights@^2.0.0`
- **Mount:** Root layout (browser auto-collection)
- **Env consumed:** None at runtime (handled by Vercel platform). CSP `connect-src` allows `https://va.vercel-scripts.com`.
- **Failure mode:** Silently no-ops outside Vercel; safe to leave mounted in non-Vercel previews.

## Zoho — ABANDONED

- **Status:** **Abandoned. Zero references in `src/` or `scripts/`.** Verified via:
  ```
  grep -rIn "ZOHO\|zoho" src/ scripts/  # no results
  ```
- **Residual:** `.env.example` still lists `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`. **Safe to remove from `.env.example`** — replaced by Twenty CRM.
- **Action:** Delete the Zoho block from `.env.example` in a chore commit.

---

## Scripts-only (NOT runtime)

These SDKs are imported only from `scripts/` and never reach `src/`:

- **`@anthropic-ai/sdk@^0.91.1`** — content audit synthesis. Files: `scripts/audit-semantic-content.ts`, `scripts/synthesize-tour-audit.ts`, `scripts/editorial-rewrite.ts`, etc. Env: `ANTHROPIC_API_KEY` (used in scripts only).
- **`@google/genai@^1.50.1`** — Gemini Flash for content scripts and Nano Banana image generation. Files: `scripts/generate-map-variants.ts`, `scripts/generate-hero-textures.ts`, `scripts/generate-map-assets.ts`, `scripts/rewrite-vi-translations.ts`. Env: `GOOGLE_API_KEY`.
- **`openai@^6.34.0`** — OpenAI for content audit batches. Files: `scripts/audit-content-openai*.ts`, `scripts/extract-and-compare.ts`, `scripts/migrate-cruise-tours.ts`. Env: `OPENAI_API_KEY` (scripts only).
- **`@mendable/firecrawl-js@^4.20.0`** + `firecrawl@^4.20.0` — competitive content scraping during the content sourcing phase.

Verification:
```
grep -rIln "@anthropic-ai\|@google/genai\|from \"openai\"" src/   # empty
grep -rIln "@anthropic-ai\|@google/genai\|from \"openai\"" scripts/  # 10+ files
```

The i18n pipeline at `scripts/i18n/` is the one `scripts/` subdirectory included in Biome's lint scope (others are excluded via `biome.json#files.includes`).

---

*Integration audit: 2026-04-30*
