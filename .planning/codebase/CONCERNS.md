# Concerns

> Last updated: 2026-04-16

## Technical Debt

### High Priority
1. **Booking stub is placeholder** — `src/components/cruise/booking-stub.tsx` shows inquiry CTA only, no real booking flow. Blocked on business decisions (payment provider, deposit model).
2. **Sanity dataset confusion** — staging dataset IS production right now. Migration to dedicated production dataset pending.
3. **Attribution storage key** — Uses "lanternroute" prefix in localStorage (`src/lib/analytics/attribution.ts`). Needs migration to brand-agnostic key if multi-brand expands.
4. **Multi-country tour region policy** — Tours spanning multiple countries have no defined region assignment strategy. TBD with client.

### Medium Priority
5. **LQIP type casting** — Scattered `as string` casts for LQIP fields across 8+ components. Sanity typegen returns `{}` for metadata.lqip. Should extract typed helper.
6. **Email validation fail-open** — `@emailcheck/email-validator-js` MX checks fail open (accept on error). Acceptable for UX but means invalid emails can get through.
7. **No shared retry utility** — Contact form and shortlist email each implement their own retry logic. Could extract to shared utility.

## Security

### Open Items
1. **No rate limiting** — Contact form and shortlist email endpoints have no rate limiting. Server actions are protected by CSRF but not throttled.
2. **Draft mode validation** — `/api/draft` validates secret but doesn't validate the redirect slug. Could be used for open redirect.
3. **CSP uses unsafe-inline** — `script-src` and `style-src` include `'unsafe-inline'` (required by Next.js/Tailwind). Standard tradeoff but worth noting.
4. **No Sentry** — Error monitoring not yet integrated. Flagged as "before go-live" requirement.

### Resolved
- Webhook HMAC — Sanity revalidation webhook uses HMAC-SHA256 verification (migrated from ?secret= param)

## Performance

### Bottlenecks
1. **Framer Motion bundle** — framer-motion is a large client-side dependency. Lazy-loaded via `src/components/animations/lazy.tsx` but still impacts hydration.
2. **Tour pagination** — Uses server action for load-more. Each page fetch hits Sanity. No client-side caching between pages.
3. **ISR revalidation** — Default 60s revalidate means stale content is possible. Webhook-based revalidation handles Sanity updates but external review data may lag.

### Optimizations in Place
- AVIF + WebP image formats via Next.js
- LQIP placeholders for all Sanity images
- Lazy loading for below-fold images
- Bundle size limit enforced (4 MB gzip)
- Embla Carousel (lightweight vs. heavy alternatives)

## Fragile Areas

1. **i18n propagation** — Every page must call `setRequestLocale(locale)` and every dynamic route must cross-product locales in `generateStaticParams()`. Easy to forget, breaks silently.
2. **Translation key sync** — Adding a new key requires updating all 5 locale JSON files. No automated check for missing keys across locales.
3. **Sanity schema versioning** — Schema changes require `pnpm typegen` regeneration. Types can drift if forgotten.
4. **Brand config coupling** — Homepage hero copy has brand-specific overrides in `src/lib/constants.ts`. H1 uses "Lantern Route" metaphor that must be rewritten for any rebrand.
5. **Shortlist localStorage** — Cross-tab sync via `useSyncExternalStore` + storage events. Complex state management that's hard to debug.
6. **Email templates** — React Email components must be rendered server-side. Template changes need manual testing via `pnpm email:dev`.

## Missing Critical Features

1. **No user accounts/login** — All interactions are anonymous. Shortlist is localStorage-only.
2. **No payment processing** — Booking is inquiry-only. Payment provider decision pending (2C2P for international cards).
3. **No Sentry** — Error monitoring not integrated. Required before go-live.
4. **No Zoho CRM** — Configured but not implemented. Inquiry data goes to email only.

## Test Coverage Gaps

1. **Locale-specific rendering** — Unit tests don't cover all 5 locales. CJK text wrapping/layout untested.
2. **Email delivery** — Shortlist email tested with mocks only. No integration test against Resend sandbox.
3. **E2E coverage** — 18 specs cover happy paths. Edge cases (network failures, slow connections, concurrent tabs) not covered.
4. **Visual regression** — `e2e/visual.spec.ts` exists but baseline screenshots may be stale.

## Dependencies at Risk

1. **next-sanity** — Tracks Next.js major versions closely. Next.js 16 upgrade path should be monitored.
2. **Resend** — Single email provider. No fallback if service is unavailable.
3. **Radix UI** — Recently consolidated under `radix-ui` package. Migration was smooth but breaking changes in majors could affect 24 UI components.
