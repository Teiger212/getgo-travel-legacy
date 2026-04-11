# Testing Patterns

**Analysis Date:** 2026-04-11

## Test Framework

**Runner:**
- Vitest v4.1.0 (replaces Jest)
- Config: `vitest.config.ts` at project root
- Environment: jsdom (browser-like environment)
- Globals: enabled (no import of `describe`, `it`, `expect` required)

**Assertion Library:**
- Vitest built-in assertions
- `@testing-library/jest-dom` via `vitest.setup.ts` for DOM matchers

**Run Commands:**
```bash
pnpm test                   # Run all tests once
pnpm test:watch            # Watch mode for development
pnpm test:coverage         # Generate coverage report (v8 provider, lcov format)
```

**Coverage:**
- Provider: v8
- Reporters: text (console), lcov (file)
- Output directory: `./coverage`
- No enforced target (0% by default)

## Test File Organization

**Location:**
- Colocated pattern: `src/lib/__tests__/utils.test.ts` (alongside source)
- Unit tests: typically under `__tests__/` subdirectory within feature folder
- E2E tests: root-level `/e2e/` directory with `.spec.ts` extension

**Naming:**
- Unit tests: `{feature}.test.ts` (e.g., `utils.test.ts`, `cruise-filters.test.ts`)
- E2E tests: `{feature}.spec.ts` (e.g., `smoke.spec.ts`, `contact-form.spec.ts`)

**Structure:**
```
src/
├── lib/
│   ├── utils.ts
│   ├── __tests__/
│   │   ├── utils.test.ts
│   │   ├── contact-schema.test.ts
│   │   └── structured-data.test.ts
├── hooks/
│   ├── use-brand-name.ts
│   └── __tests__/
│       └── cruise-filters.test.ts
├── sanity/
│   └── lib/
│       ├── fetch.ts
│       └── __tests__/
│           └── fetch.test.ts
e2e/
├── smoke.spec.ts
├── contact-form.spec.ts
├── cruise-filters.spec.ts
└── ...
```

## Test Structure

**Suite Organization:**
```typescript
import { describe, expect, it } from "vitest"

describe("featureName()", () => {
  it("specific behavior: success case", () => {
    expect(result).toBe(expected)
  })

  it("specific behavior: error case", () => {
    expect(result).toEqual(expectedError)
  })

  describe("nested context", () => {
    it("more specific case", () => {
      expect(result).toBe(expected)
    })
  })
})
```

**Patterns:**
- Setup: `beforeEach()` hooks for test isolation, mocking state
- Teardown: `afterEach()` hooks for cleanup (reset mocks, clear state)
- Assertions: Use Vitest built-in `expect()` with chainable matchers

**Example from `src/lib/__tests__/utils.test.ts`:**
```typescript
describe("cn()", () => {
  it("merges class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar")
  })

  it("deduplicates conflicting Tailwind classes (tailwind-merge)", () => {
    expect(cn("p-4", "p-2")).toBe("p-2")
  })

  it("handles falsy values gracefully", () => {
    expect(cn("foo", undefined, "bar")).toBe("foo bar")
  })
})
```

## Mocking

**Framework:** `vi` from vitest

**Patterns:**
- `vi.mock()` for module mocking (entire files)
- `vi.fn()` for function mocks
- `vi.hoisted()` for mocks accessed before imports (allows mutation)

**Hoisted mocks (used in async module tests):**
```typescript
const mocks = vi.hoisted(() => ({
  buildInquiryEmail: vi.fn(() => ({ html: "...", subject: "..." })),
  getInquiryRecipients: vi.fn(() => ({ from: "...", to: "..." })),
}))

vi.mock("@/lib/contact-inquiry", () => ({
  buildInquiryEmail: mocks.buildInquiryEmail,
  getInquiryRecipients: mocks.getInquiryRecipients,
}))

describe("sendContactEmail", () => {
  beforeEach(() => {
    mocks.buildInquiryEmail.mockClear()
    mocks.getInquiryRecipients.mockClear()
  })
  // ... tests
})
```

**Example from `src/sanity/lib/__tests__/fetch.test.ts`:**
```typescript
vi.mock("next/headers", () => ({
  draftMode: vi.fn().mockResolvedValue({ isEnabled: false }),
}))

vi.mock("@/sanity/lib/client", () => ({
  get isSanityConfigured() {
    return mockClientState.isSanityConfigured
  },
  get client() {
    if (!mockClientState.isSanityConfigured) return null
    return {
      fetch: mockClientState.fetchFn,
    }
  },
}))
```

**What to Mock:**
- External APIs (Resend, Sanity client)
- Next.js internals (`next/headers`, `next/navigation`)
- Environment-specific behavior (draft mode, server config)

**What NOT to Mock:**
- Pure utility functions (cn(), getLqip())
- Filter/sort helpers without side effects
- Schema validators (Zod)
- Internal business logic — test real behavior

## Fixtures and Factories

**Test Data:**
- Inline objects for simple cases
- Reusable constants for repeated shapes
- No dedicated fixture library (keep dependencies light)

**Example from `src/hooks/__tests__/cruise-filters.test.ts`:**
```typescript
describe("sortCruises()", () => {
  const cruises = [
    { name: "Zephyr", price: 300, rating: 4.2 },
    { name: "Aurora", price: 100, rating: 4.9 },
    { name: "Mist", price: 200, rating: 4.5 },
  ]

  it("sorts by rating descending (default)", () => {
    const sorted = sortCruises(cruises, "rating")
    expect(sorted[0].name).toBe("Aurora")
  })
})
```

**Location:**
- Inline within test files (no external fixture files)
- Repeat test data when each test needs different inputs
- Extract shared test data only if used across multiple describe blocks

## Coverage

**Requirements:** None enforced (0% by default, no CI gate)

**View Coverage:**
```bash
pnpm test:coverage
# View report at ./coverage/index.html
```

**Coverage files generated:**
- `./coverage/` directory with lcov HTML report
- Used for manual review, not gated by CI

## Test Types

**Unit Tests:**
- Scope: Pure functions, utilities, helpers
- Approach: Test happy path + edge cases + error conditions
- Location: `src/lib/__tests__/`, `src/hooks/__tests__/`
- Examples: filter helpers, validators, data mappers

**Integration Tests:**
- Scope: Data fetching, mocked APIs, schema validation
- Approach: Mock external dependencies (Sanity, Resend), test data flow
- Location: `src/sanity/lib/__tests__/`, `src/app/actions/*.test.ts`
- Example from `src/app/actions/contact.test.ts`: Mocks email builder, Resend API, spam detector

**E2E Tests:**
- Framework: Playwright v1.58.2
- Scope: Full user flows (navigation, form submission, filtering)
- Approach: No mocks — test against real localhost dev server
- Location: `/e2e/` directory with `.spec.ts` files
- Config: `playwright.config.ts` (auto-generated by `pnpm exec playwright install chromium`)

## Common Patterns

**Async Testing:**
```typescript
it("calls client.fetch with correct params", async () => {
  mockClientState.fetchFn.mockResolvedValueOnce([{ _id: "1" }])
  const { sanityFetch } = await import("@/sanity/lib/fetch")

  const result = await sanityFetch({
    query: "*[_type == 'cruise']",
    params: { language: "en" },
  })

  expect(mockClientState.fetchFn).toHaveBeenCalledWith(
    "*[_type == 'cruise']",
    { language: "en" },
    expect.any(Object)
  )
})
```

**Error Testing (Zod schema validation):**
```typescript
it("fails when name is missing", () => {
  const result = contactSchema.safeParse({
    email: "jane@example.com",
    message: "Hello, I would like to book a cruise.",
  })
  expect(result.success).toBe(false)
})

it("fails when name is empty string", () => {
  const result = contactSchema.safeParse({
    name: "",
    email: "jane@example.com",
    message: "Hello, I would like to book a cruise.",
  })
  expect(result.success).toBe(false)
})
```

**E2E: Page Error Tracking:**
```typescript
test.describe("Smoke Tests", () => {
  let pageErrors: Error[] = []

  test.beforeEach(async ({ page }) => {
    pageErrors = []
    page.on("pageerror", (error) => {
      pageErrors.push(error)
    })
  })

  test.afterEach(async () => {
    expect(pageErrors, "Expected no uncaught JS errors").toHaveLength(0)
  })

  test("homepage loads", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator("main")).toBeVisible()
    const title = await page.title()
    expect(title).toBeTruthy()
  })
})
```

**E2E: Form Testing with Validation:**
```typescript
test("shows validation errors on empty submission", async ({ page }) => {
  await page.goto("/contact")
  await expect(page.locator("main")).toBeVisible()

  const submitButton = page.locator("button[type='submit']")
  await submitButton.click()

  const errors = page.locator("p.text-destructive")
  await expect(errors.first()).toBeVisible()
  await expect(page.getByText("Name is required")).toBeVisible()
})

test("shows invalid email error", async ({ page }) => {
  await page.fill("#name", "Test User")
  await page.fill("#email", "not-an-email")
  await page.fill("#message", "This is a test message that is long enough to pass validation")

  const submitButton = page.locator("button[type='submit']")
  await submitButton.click()

  await expect(page.getByText("Invalid email address")).toBeVisible()
})
```

**E2E: Navigation Testing:**
```typescript
test("cruise detail page loads via navigation", async ({ page }) => {
  await page.goto("/cruises")
  await expect(page.locator("main")).toBeVisible()

  // Click the first cruise product card
  const cardLink = page.locator("a[href*='/cruises/']").first()
  await expect(cardLink).toBeVisible()
  await cardLink.click()

  await page.waitForURL(/\/cruises\//)
  await expect(page.locator("main")).toBeVisible({ timeout: 15_000 })
  await expect(page.locator("h1")).toBeVisible()
})
```

## Mocking Strategy

**Sanity Fetch Mock (common pattern):**
- Mock `@/sanity/lib/client` with configurable `isSanityConfigured` getter
- Mock `next/headers` for `draftMode()`
- Use hoisted state to mutate mock behavior per test
- Import module dynamically after mocks are set up (via `await import()`)

**Email/API Mocks:**
- Mock API client libraries (Resend, Anthropic)
- Mock global `fetch` for HTTP calls
- Verify call count, arguments, return values

**See examples in:**
- `src/sanity/lib/__tests__/fetch.test.ts` (Sanity client mocking)
- `src/app/actions/contact.test.ts` (email API mocking)

---

*Testing analysis: 2026-04-11*
