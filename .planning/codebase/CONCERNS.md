# Codebase Concerns

**Analysis Date:** 2026-04-11

## Tech Debt

**Webhook Authentication Method (HMAC Migration Pending)**
- Issue: Memory indicates Sanity webhook still using `?secret=` query parameter instead of HMAC
- Files: `src/app/api/revalidate/route.ts`
- Impact: Query parameter secrets are logged in server logs, less secure than HMAC-signed headers
- Fix approach: Environment variable `SANITY_REVALIDATE_SECRET` is already integrated into HMAC verification; configure Sanity webhook to send `sanity-webhook-signature` header instead of query parameter

**Draft Mode Token Exposure**
- Issue: `process.env.SANITY_API_TOKEN` is accessed in client-side code path during draft mode
- Files: `src/sanity/lib/fetch.ts` (lines 70)
- Impact: Token is bound to fetch client config, but should remain server-only; any future client-side rendering could leak token
- Fix approach: Ensure all draft-mode fetches remain in server components; add runtime check to prevent draft mode token access from client context

**Unclear Error Handling for Sanity Queries**
- Issue: Sanity fetch functions return `null` on configuration errors or network failures without distinguishing between "no data" and "error"
- Files: `src/sanity/lib/fetch.ts` (lines 28-29, 54-55)
- Impact: Pages consuming null results cannot differentiate between "product doesn't exist" and "Sanity client misconfigured"
- Fix approach: Return typed errors from `sanityFetch()` or add explicit try/catch with logging for configuration/network issues

**Analytics Attribution Storage Not Cleared**
- Issue: `localStorage` attribution state persists indefinitely with no expiration or cleanup
- Files: `src/lib/analytics/attribution.ts` (line 1, storage key: `lanternroute.analytics.attribution.v1`)
- Impact: Users who clear site data won't have attribution cleared; old snapshots accumulate; rebranding to "GetGo Travel" leaves old "lanternroute" key in localStorage
- Fix approach: Add 30-day expiration check in `readAttributionState()`, or migrate to session storage for first-touch (persistent for booking flow), last-touch as session-only

**Contact Form Email Validation Fail-Open**
- Issue: Email MX validation is wrapped in try/catch with silent fail
- Files: `src/app/actions/contact.ts` (lines 90-102)
- Impact: If email validator crashes (DNS lookup timeout, library error), submission proceeds unchecked; spam risk
- Fix approach: Log validation errors separately; optionally fail-closed for production (reject if validator unavailable)

**Retry Logic Hardcoded**
- Issue: Contact email retry attempts (3) and backoff timing (250ms incremental) are hardcoded
- Files: `src/app/actions/contact.ts` (lines 35, 59)
- Impact: Cannot adjust retry behavior without code change; doesn't match Resend API behavior (exponential backoff recommended)
- Fix approach: Move to constants or environment variables; implement exponential backoff (250ms → 500ms → 1000ms)

## Known Bugs

**No Detected Issues**
- Code quality audit was performed 2026-03-27; recent commits show quality improvements and careful tooling
- No active TODOs, FIXMEs, or HACKs found in codebase
- Static type checking (TypeScript strict mode) and Biome linting are consistently applied

## Security Considerations

**Content Security Policy Too Permissive**
- Issue: CSP allows `'unsafe-inline'` for scripts and styles
- Files: `next.config.ts` (lines 29-40)
- Impact: Reduces XSS protection; any injected script can execute; should migrate to nonces or strict CSP
- Mitigation: CSP is necessary for Google Analytics/GTM; current approach is standard for GA integration
- Recommendations: 
  1. Use nonce-based CSP for user-controlled content (blog body, user submissions)
  2. Document why `unsafe-inline` is required (Next.js Tailwind, GA)
  3. Consider switching to GA4 via `gtag` script bundle with reduced CSP surface

**Email Input Handling in Contact Form**
- Issue: Email is trimmed but not further sanitized; used directly in HTML email template
- Files: `src/app/actions/contact.ts` (line 45), `src/lib/contact-inquiry.ts` (lines 16-23)
- Impact: If email contains HTML special chars, they're escaped in email builder; low risk but inconsistent
- Recommendations: Continue escaping in `escapeHtml()` function; validates are in place

**LQIP Type Casting**
- Issue: LQIP values cast `as string` because Sanity TypeGen infers `{}`
- Files: `src/app/[locale]/(site)/blog/page.tsx` (line 74), `src/app/[locale]/(site)/cruises/[slug]/page.tsx` (implied in similar pattern)
- Impact: Type safety gap; if LQIP is missing, casting silently converts `undefined` to string
- Fix approach: Create typed helper `extractLqip(asset)` that validates presence before casting

**Open Redirect Vulnerability Mitigated**
- Files: `src/app/api/draft/route.ts` (lines 14-17)
- Status: Properly validated — slug must start with `/` and not `//` or contain `://`
- No action needed

## Performance Bottlenecks

**Sanity Query Complexity in Blog Detail**
- Problem: `BLOG_POST_BY_SLUG_QUERY` includes nested translations on `relatedProducts` with 4-way coalesce pattern
- Files: `src/sanity/lib/queries.ts` (lines 136-143)
- Impact: Each related product triggers up to 4 translation lookups (cruiseTranslation EN, tourTranslation EN + fallback); N+1 pattern for 5+ related products
- Improvement path: 
  1. Flatten translation fields into query at relationship level (reference join instead of nested coalesce)
  2. Limit related products to 3 items max
  3. Cache translated product summaries separately via tags

**Image LQIP Generation at Request Time**
- Problem: LQIP is fetched from Sanity metadata; if missing, image loads without placeholder
- Files: Multiple pages (cruises/page, blog/page) use `featuredImageLqip as string` pattern
- Impact: Slower perceived performance on slow connections; LQIP is already computed by Sanity; migration needed
- Improvement path: Ensure Sanity webhook generates/updates LQIP for all new images; use fallback SVG placeholder

**Blog Grid Infinite Load Pagination Unoptimized**
- Problem: `fetchAllTours()` loads entire tour list in memory; `BlogGrid` component doesn't implement pagination
- Files: `src/app/[locale]/(site)/tours/actions.ts` (lines 65-83) has pagination; blog does not
- Impact: Blog index loads all posts; no limit; grows linearly with content
- Improvement path: Implement pagination on blog grid matching tour grid pattern; add post count limit or use ISR to regenerate

**Layout Root Metadata Regeneration on Every Request**
- Problem: `generateMetadata()` in `src/app/[locale]/(site)/page.tsx` calls `getBrandName()` on every request
- Files: `src/app/[locale]/(site)/page.tsx` (line 28)
- Impact: Unnecessary I/O if brand name is constant; should be cached or moved to build time
- Improvement path: Store brand name in Sanity site settings or constant; call once per locale during ISR

## Fragile Areas

**Locale Validation in Server Actions**
- Files: `src/app/[locale]/(site)/tours/actions.ts` (lines 17-29)
- Why fragile: Hardcoded locale array imported from `@/i18n/config`; if locales change, validations don't auto-sync
- Safe modification: Create shared `isValidLocale(locale)` utility; validate region IDs the same way
- Test coverage: `src/i18n/__tests__/config.test.ts` exists but doesn't test action validation

**Translation Coalesce Pattern Brittle to Schema Changes**
- Problem: Query template strings assume specific translation field structure; adding/removing fields requires updates in 3 places (const, query, type)
- Files: `src/sanity/lib/queries.ts` (lines 19-71)
- Why fragile: Easy to add field to child type but forget to add to projection; creates partial data bugs
- Safe modification: 
  1. Create TypeScript interfaces for each projection shape to prevent drift
  2. Use Sanity's `@projection` directive instead of manual field lists
  3. Add pre-commit hook to validate all queries against schema

**Blog Author Reference Resolution Missing Fallback**
- Problem: Blog post requires `author` reference; if author is deleted, query fails or returns null author
- Files: `src/sanity/lib/queries.ts` (lines 145-149), `src/app/[locale]/(site)/blog/page.tsx` (lines 75-82)
- Safe modification: Add optional chaining; render "Unknown Author" instead of null
- Test coverage: No test for missing author scenario

**Region Enum Hardcoded in Multiple Places**
- Problem: Valid region IDs are checked in `fetchTours()` by array lookup; if region deleted in Sanity, validation still passes
- Files: `src/app/[locale]/(site)/tours/actions.ts` (line 18), `src/data/regions.ts`
- Safe modification: Fetch valid regions from Sanity on each request, or cache with short TTL
- Impact: Tours with deleted regions won't filter correctly

**Product Card Fallback Data Inconsistent**
- Problem: Cruise/tour cards have default values (`?? 0`, `?? []`, `?? undefined`) applied inconsistently
- Files: `src/app/[locale]/(site)/tours/actions.ts` (lines 52-60), `src/app/[locale]/(site)/cruises/page.tsx` (lines 45-52)
- Why fragile: Component expects certain fields non-null; Sanity schema doesn't enforce required fields
- Safe modification: 
  1. Add `required: true` to critical fields in Sanity schema (name, price, durationDays)
  2. Create typed mapper function `mapTourToCardSafe()` that validates and provides explicit defaults

## Scaling Limits

**Sanity API Rate Limits Not Documented**
- Current capacity: Unlimited for free tier (50k queries/month); paid tier higher
- Limit: Concurrent requests during surge; no circuit breaker in place
- Files: `src/sanity/lib/client.ts`, `src/sanity/lib/fetch.ts`
- Scaling path: 
  1. Add request queue/semaphore to limit concurrent Sanity requests
  2. Monitor API quota usage via Sanity dashboard
  3. Implement cache warming for high-traffic pages before ISR revalidation

**ISR Revalidation Concurrency Unbounded**
- Problem: Webhook-triggered revalidation tags don't limit concurrent requests; mass Sanity publish can spike server CPU
- Files: `src/app/api/revalidate/route.ts` (lines 66-68)
- Limit: Next.js 16 can handle ~10-20 concurrent ISR builds before queueing
- Scaling path: Add request deduplication (e.g., `Map<tag, Promise>` to prevent duplicate in-flight requests)

**Tour Pagination Default Page Size Assumption**
- Problem: Tours page size hardcoded to 24; no way to detect when tour count exceeds pre-rendered static params
- Files: `src/lib/constants.ts` (TOURS_PAGE_SIZE), `src/app/[locale]/(site)/tours/[slug]/page.tsx` (generateStaticParams)
- Limit: Once tour count > ~1000, ISR builds for all tour slug pages become slow
- Scaling path: 
  1. Implement dynamic route segments instead of pre-rendering all slugs
  2. Cache slug list separately with shorter TTL than content

## Dependencies at Risk

**No High-Risk Dependencies Detected**
- Versions are recent and maintained: Next.js 16, React 19, Sanity v5, TypeScript 5
- No deprecated packages in use (previous audit addressed this)
- AI SDKs (`@anthropic-ai/sdk`, `@google/generative-ai`) are dev-only; not bundled

**Anthropic SDK Unused in Production**
- Status: Installed but not imported in runtime code
- Impact: Increases bundle size if accidentally imported; should remove from dependencies
- Recommendation: Remove `@anthropic-ai/sdk` from `dependencies` if not used; keep only in devDependencies if needed for scripts

## Missing Critical Features

**No Analytics Error Tracking**
- Problem: Sanity fetch errors, API failures, and critical JS errors are not tracked in Sentry or error log
- Impact: Cannot detect regressions in production until user reports
- Fix approach: 
  1. Integrate Sentry before launch (memory confirms "Sentry before go-live")
  2. Add error boundary wrapper for critical components
  3. Log API failures with context (endpoint, status, duration)

**No Rate Limiting on Contact Form**
- Problem: Form can be submitted unlimited times from same IP/session
- Files: `src/app/actions/contact.ts`, `src/app/[locale]/(site)/contact/contact-form.tsx`
- Impact: Spam/DoS risk
- Fix approach: 
  1. Add IP-based rate limit (e.g., 5 submissions per hour via `x-forwarded-for` header)
  2. Add CAPTCHA if spam increases
  3. Add honeypot field (`website` field exists but only checks if present, not validates value)

**No Booking System Integration**
- Problem: All booking CTAs redirect to contact form; no self-service booking flow
- Impact: Cannot capture structured booking data (dates, travelers, preferences)
- Status: Expected for v1 (memory: "build stubs only for v1"); not a bug, design decision

**Missing Locale Completeness Validation**
- Problem: No check that all pages have translations in all 5 locales
- Impact: Content gaps undetected; users see untranslated placeholders
- Fix approach: Add pre-build script to validate translation keys exist in all locale files

## Test Coverage Gaps

**E2E Test Coverage Missing**
- What's not tested: 
  - Full user journey (homepage → cruises grid → detail → contact form)
  - Mobile navigation menu interactions
  - Locale switching across pages
  - Draft mode preview access control
  - Related products rendering on blog detail
- Files: `/src` has 16 test files but all are unit/integration; no E2E tests
- Risk: Regressions in page routing, locale handling, or layout components go undetected until production
- Priority: HIGH — E2E tests should cover happy path + locale switching before launch

**Contact Form Email Delivery Not Tested**
- What's not tested: 
  - Resend API failures with retry logic
  - Email template HTML rendering
  - Spam detection (honeypot field)
  - Email validation edge cases (subdomains, plus addressing)
- Files: `src/app/actions/contact.test.ts` (59 lines) tests form validation only, not email delivery
- Risk: Contact emails may fail silently; users think message sent but nothing arrives
- Priority: HIGH — Add integration test with Resend mock

**Analytics Attribution Tracking Not Tested**
- What's not tested: 
  - First-touch vs last-touch capture
  - localStorage persistence across sessions
  - Locale/pathname extraction
  - External referrer detection
- Files: `src/lib/__tests__/attribution.test.ts` (16 test files) but attribution logic incomplete
- Risk: Attribution data sent to analytics is malformed or inconsistent
- Priority: MEDIUM — Add snapshot tests for attribution payloads

**Image Rendering and LQIP Loading Not Tested**
- What's not tested: 
  - LQIP placeholder rendering when image loads
  - Fallback when LQIP missing
  - Image format negotiation (AVIF → WebP → JPEG)
- Risk: Users see blank space or broken images on slow connections
- Priority: MEDIUM — Add visual regression tests via Playwright

**Sanity Query Type Generation Not Validated**
- What's not tested: 
  - Generated types match query return shapes
  - Missing fields in projections cause type errors
- Files: `src/sanity/types.generated.ts` is auto-generated; no validation step
- Risk: Query changes silently produce mismatched types; caught at runtime
- Priority: MEDIUM — Add test to verify query result types match expectations

## Other Risk Areas

**Timezone Handling Not Documented**
- Issue: Blog publish dates, cruise dates, and analytics timestamps may use different timezone contexts
- Files: Multiple (blog/page.tsx uses `publishedAt`, queries assume UTC)
- Risk: Date-based sorting or filtering produces wrong results in non-UTC timezones
- Fix approach: Document timezone strategy; use ISO8601 strings with Z suffix; convert client-side to user locale

**Image Asset Hot Linking Risk**
- Issue: Sanity CDN images (`cdn.sanity.io`) are referenced directly; if Sanity account is compromised, images could be replaced
- Files: `next.config.ts` allows all `cdn.sanity.io` paths
- Impact: Low risk given Sanity security posture, but not mitigated
- Fix approach: Optional — restrict to specific image IDs or use Sanity image optimization APIs exclusively

---

*Concerns audit: 2026-04-11*
