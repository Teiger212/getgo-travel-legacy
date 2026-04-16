# Testing

> Last updated: 2026-04-16

## Test Stack
- **Unit/Integration**: Vitest v4.1.4 + @vitejs/plugin-react v6.0.1
- **E2E**: Playwright v1.59.1 (Chromium headless)
- **DOM Testing**: @testing-library/react v16.3.2 + @testing-library/jest-dom v6.9.1 + @testing-library/user-event v14.6.1
- **Coverage**: @vitest/coverage-v8 (v8 provider, lcov + text reporters)

## Configuration

### Vitest (`vitest.config.ts`)
- Environment: `node` (not jsdom — jsdom available via `@testing-library/react`)
- Globals: `true` (no need to import `describe`, `it`, `expect`)
- Setup: `vitest.setup.ts` (loads @testing-library/jest-dom matchers)
- Path alias: `@/` → `./src/`
- Include: `src/**/*.test.{ts,tsx}`, `scripts/**/*.test.ts`, `tests/**/*.test.ts`
- Coverage directory: `./coverage`

### Playwright (`playwright.config.ts`)
- Browser: Chromium headless shell
- Base URL: `http://localhost:3000`
- Web server: `pnpm dev` (auto-started)

## Test File Locations

### Unit Tests (colocated `__tests__/` pattern)
- `src/lib/__tests__/utils.test.ts` — cn() utility
- `src/lib/__tests__/utils-getLqip.test.ts` — LQIP helper
- `src/lib/__tests__/i18n-metadata.test.ts` — hreflang generation
- `src/lib/__tests__/icon-map.test.ts` — icon resolver
- `src/lib/__tests__/reading-time.test.ts` — blog reading time
- `src/lib/__tests__/structured-data.test.ts` — JSON-LD generation
- `src/lib/__tests__/product-mappers.test.ts` — Sanity data transforms
- `src/lib/__tests__/sanity-mappers.test.ts` — Sanity data transforms
- `src/lib/__tests__/cruise-filter-helpers.test.ts` — cruise filter logic
- `src/lib/__tests__/tour-filter-helpers.test.ts` — tour filter logic
- `src/lib/__tests__/contact-inquiry.test.ts` — email delivery logic
- `src/lib/__tests__/contact-schema.test.ts` — Zod validation
- `src/lib/__tests__/attribution.test.ts` — UTM attribution
- `src/lib/analytics/events.test.ts` — GA4 events
- `src/lib/shortlist-email.test.ts` — shortlist email delivery
- `src/lib/shortlist/email-skip-check.test.ts` — email dedup logic
- `src/lib/shortlist/storage.test.ts` — localStorage persistence
- `src/hooks/__tests__/cruise-filters.test.ts` — filter hook
- `src/hooks/use-shortlist.test.tsx` — shortlist hook
- `src/sanity/lib/__tests__/fetch.test.ts` — sanityFetch wrapper

### Component Tests
- `src/components/shortlist/save-button.test.tsx` — save button behavior
- `src/components/shortlist/shortlist-drawer.test.tsx` — drawer UI
- `src/components/shortlist/shortlist-email-form.test.tsx` — email form

### API Route Tests
- `src/app/api/shortlist/click/route.test.ts` — click tracking
- `src/app/api/shortlist/unsubscribe/route.test.ts` — unsubscribe handler

### Server Action Tests
- `src/app/actions/contact.test.ts` — contact form with Resend + retries

### E2E Tests (18 specs in `e2e/`)
- `e2e/smoke.spec.ts` — basic page loads
- `e2e/navigation.spec.ts` — nav links, routing
- `e2e/i18n.spec.ts` — locale switching
- `e2e/contact-form.spec.ts` — form validation + submission
- `e2e/cruise-filters.spec.ts` — cruise filter interactions
- `e2e/tour-grid.spec.ts` — tour pagination
- `e2e/blog-filters.spec.ts` — blog filtering
- `e2e/image-gallery.spec.ts` — lightbox behavior
- `e2e/booking-stub.spec.ts` — booking CTA
- `e2e/hero-guided-selector.spec.ts` — hero interaction
- `e2e/homepage-reviews.spec.ts` — testimonials
- `e2e/mobile.spec.ts` — mobile nav, responsive
- `e2e/not-found.spec.ts` — 404 handling
- `e2e/seo.spec.ts` — meta tags, structured data
- `e2e/shortlist-flow.spec.ts` — shortlist add/remove
- `e2e/shortlist-persistence.spec.ts` — cross-page persistence
- `e2e/shortlist-save.spec.ts` — save + email flow
- `e2e/visual.spec.ts` — visual regression

## Testing Patterns

### Mocking (Vitest)
- Hoisted mocks for async modules: `vi.hoisted()` + `vi.mock()`
- Mock Sanity fetch: `vi.mock("@/sanity/lib/fetch")` with typed returns
- Mock Resend: `vi.mock("resend")` with `send()` spy
- Mock next-intl: `vi.mock("next-intl/server")` for `getTranslations()`
- Mock headers/cookies: `vi.mock("next/headers")` for server-side tests

### React Component Testing
- Render with `@testing-library/react`
- User events via `@testing-library/user-event`
- Query by role/text (accessible queries preferred)

### E2E Patterns (Playwright)
- `page.on("pageerror")` — capture JS errors during navigation
- `page.goto()` + `page.waitForLoadState("networkidle")` for stable assertions
- `localStorage.setItem()` via `page.evaluate()` for seeding test state
- `page.locator()` with CSS/role selectors
- `expect(page).toHaveTitle()` / `toHaveURL()` for navigation assertions

## Running Tests
- `pnpm test` — run all Vitest tests once
- `pnpm test:watch` — Vitest in watch mode
- `pnpm test:coverage` — Vitest with v8 coverage report
- `pnpm exec playwright test` — run all E2E tests
- `pnpm exec playwright test --ui` — interactive E2E test UI
- `pnpm exec playwright test e2e/smoke.spec.ts` — run specific spec
