# Stack Research

**Domain:** Vietnam travel agency — launch-ready additions to existing Next.js 16 + Sanity v3 app
**Researched:** 2026-03-22
**Confidence:** HIGH for testing/CI, MEDIUM for email/CRM (service depends on client preferences)

---

## What Already Exists (Do NOT Re-Add)

The following are already in `package.json` and fully configured:

- Next.js 16.1.6, React 19.2.3, TypeScript 5.x
- react-hook-form v7.71.2 + zod v4.3.6 (form validation is ready)
- Sanity v5.16.0 + next-sanity v12.1.1 (CMS is fully wired)
- next-intl v4.8.3 (5-locale i18n is working)
- Framer Motion v12.36.0, sonner v2.0.7, shadcn/ui + Radix UI
- Biome v2.4.8 (linting + formatting)
- Zoho CRM env vars declared (`ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, `ZOHO_REFRESH_TOKEN`)

---

## Recommended Stack Additions

### 1. Testing Foundation

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| vitest | ^3.2.0 | Unit + integration test runner | Native ESM, fastest DX with Next.js App Router; replaces Jest which requires heavy transform config for RSC/ESM. Works directly with TypeScript without babel. |
| @vitejs/plugin-react | ^4.5.0 | JSX transform for Vitest | Required for React component tests under Vitest |
| @testing-library/react | ^16.3.0 | Component testing utilities | Industry standard; `userEvent` covers tap/click/keyboard for accessibility testing |
| @testing-library/user-event | ^14.6.1 | Realistic user interaction simulation | Required alongside @testing-library/react for event testing |
| @testing-library/jest-dom | ^6.6.3 | DOM assertion matchers | `toBeInTheDocument()`, `toHaveTextContent()` etc. — compatible with Vitest via `expect.extend` |
| msw | ^2.10.0 | API mocking (Mock Service Worker) | Intercepts fetch at network level; works in both browser and Node. Best pattern for mocking Sanity `fetch` calls and form submission routes. |
| @playwright/test | ^1.52.0 | End-to-end browser testing | Critical paths: contact form submission, booking inquiry, locale switching. Playwright has first-class Next.js support and works well with App Router. |

**What NOT to Use for Testing:**

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Jest | Requires heavy babel/jest transform config to handle Next.js App Router, RSC, and ESM modules. Constant friction with Tailwind CSS 4 + Framer Motion | Vitest |
| Cypress | Slower startup, heavier process, weaker network interception than Playwright; Playwright has overtaken it for Next.js apps | Playwright |
| @testing-library/react v14 or v15 | Not compatible with React 19 concurrent features | @testing-library/react v16+ |

**Test scope for launch:**
- Unit: zod schemas (booking/inquiry form validation), utility functions in `src/lib/`
- Integration: form submission handlers (contact, inquiry), Sanity fetch wrappers
- E2E (smoke only): submit contact form, navigate locale switcher, cruise/tour detail page load

---

### 2. Contact Form Submission (Email)

The contact form UI exists. It needs a backend to actually send emails.

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Resend | ^4.3.0 | Transactional email sending | Best Next.js App Router integration — first-class support via `@resend/react` for JSX email templates. Generous free tier (3K emails/mo). No SMTP config. Vietnamese-friendly (no regional restrictions). |
| react-email | ^4.0.1 | Email template components | JSX-based email templates that render to HTML. Pairs with Resend. Eliminates hand-written HTML email hell. |

**Alternative:** If the team already has a Zoho Mail account (likely, given Zoho CRM env vars), use Zoho Mail SMTP via `nodemailer`. Simpler but loses JSX templates and requires SMTP credentials management.

**Recommended API route:** `POST /api/contact` — validates with zod (schema already in place via react-hook-form), sends via Resend, optionally creates Zoho CRM lead.

**What NOT to Use:**

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| SendGrid | Over-engineered for this scale; pricing jumped significantly; API DX worse than Resend | Resend |
| Mailchimp transactional (Mandrill) | Paid add-on only, no free tier for transactional | Resend |
| AWS SES | Requires AWS account, sandbox mode approval, higher DevOps overhead | Resend |
| nodemailer with Gmail | Gmail rate limits, App Password auth, unreliable for production | Resend |

---

### 3. CRM Integration (Zoho)

Zoho env vars are already declared. The integration just needs to be wired.

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| No SDK needed | — | Zoho CRM v7 REST API via fetch | Zoho's official Node SDK (`zoho-crm-sdk`) is outdated and poorly typed. The REST API with OAuth2 refresh token is simpler and already modeled by the env vars in place. |

**Implementation pattern:**
```
POST /api/contact
  → validate with zod
  → send email via Resend
  → POST to Zoho CRM /crm/v7/Leads with refresh_token flow
  → return success
```

**Token refresh:** Zoho access tokens expire in 1 hour. Implement a server-side `getZohoAccessToken()` that exchanges `ZOHO_REFRESH_TOKEN` for a fresh access token on each API call. No persistent storage needed — stateless refresh pattern.

---

### 4. Booking/Inquiry Flow

The booking model is TBD per PROJECT.md. Recommendations by model:

**Model A: Inquiry Form (Recommended for launch)**

No additional packages needed. Extend existing react-hook-form + zod pattern with:
- Multi-step form (controlled with React state, no library needed)
- Date picker already installed (`react-day-picker v9`)
- Guest count with number input
- Cruise/tour selection (pass slug from detail page via URL params)

Route: `POST /api/inquiry` — same pattern as contact, creates a Zoho CRM Deal instead of Lead.

**Model B: External Booking (e.g., Bokun, FareHarbor, Viator)**

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| iframe embed | — | External booking widget | Bokun/FareHarbor provide iframe widgets. Zero backend work. Loses brand consistency but gets you live fastest. |

If Bokun: no npm package; inject their JS widget via `next/script` with `strategy="lazyOnload"`. Update CSP in `next.config.ts` to allowlist Bokun/FareHarbor domains.

**Model C: On-site payment (Out of scope per PROJECT.md)**

Explicitly excluded. Do not implement Stripe/PayPal/VNPay at launch.

---

### 5. Packages Product Type (Sanity Schema)

No new npm packages needed. Follow the existing parent+child pattern:

- `src/sanity/schemas/package.ts` — parent doc (locale-independent fields: price, duration, images)
- `src/sanity/schemas/packageTranslation.ts` — child doc (translated fields: name, description, highlights)
- Reuse `tourTranslation.ts` as the template — nearly identical structure
- Pages: `src/app/[locale]/(site)/packages/page.tsx` + `[slug]/page.tsx`

Add to revalidation webhook in `src/app/api/revalidate/route.ts`:
```ts
case 'package': return ['/packages', '/'];
```

---

### 6. CI/CD Pipeline (GitHub Actions)

No npm packages. Pure GitHub Actions YAML.

**Recommended workflow file:** `.github/workflows/ci.yml`

```yaml
# Trigger: push to main + all PRs
# Jobs (run in parallel where possible):
# 1. lint       → biome check src/
# 2. typecheck  → npx tsc --noEmit
# 3. test       → vitest run (unit + integration)
# 4. build      → next build (catches static generation errors)
# 5. e2e        → playwright test (after build, on main only)
```

**Key decisions:**
- E2E only on `main` (not PRs) — too slow for PR feedback loop
- Build job catches real errors that typecheck misses (ISR, generateStaticParams failures)
- No Vercel deployment action needed if Vercel is connected to GitHub repo (auto-deploys on push)
- Cache `node_modules` and `.next/cache` between runs

**Deployment:**

| Option | Why |
|--------|-----|
| Vercel (recommended) | Native Next.js support, zero config for App Router, ISR, Image Optimization, Edge middleware. Free hobby tier covers launch traffic. |
| Coolify (self-hosted) | If client wants VPS control or cost reduction at scale. More DevOps overhead. |

---

## Full Installation Commands

```bash
# Testing
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event @testing-library/jest-dom msw @playwright/test

# Email
npm install resend react-email

# No new installs for: CRM (fetch), Packages (schema only), CI/CD (YAML only)
```

**Playwright browser install (one-time, in CI and locally):**
```bash
npx playwright install --with-deps chromium
```

---

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| vitest ^3.2.0 | React 19, Next.js 16 | Requires `@vitejs/plugin-react` for JSX. Set `environment: 'jsdom'` in vitest config for component tests. |
| @testing-library/react ^16.3.0 | React 19.2.x | v16 is the React 19-compatible release. v15 and below will throw act() warnings with React 19. |
| msw ^2.10.0 | Next.js App Router, Node 20 | Use `setupServer` from `msw/node` in tests. Browser MSW only needed for Storybook (not applicable here). |
| @playwright/test ^1.52.0 | Next.js 16, Node 20 | Run against `next start` or `next dev`. Use `webServer` config in playwright.config.ts to auto-start. |
| resend ^4.x | Next.js App Router | Use in Server Actions or Route Handlers only (server-side). Never import in client components. |
| react-email ^4.x | React 19 | Render email templates server-side with `render()` from `@react-email/render`. |

---

## Alternatives Considered

| Recommended | Alternative | When Alternative is Better |
|-------------|-------------|---------------------------|
| Vitest | Jest | If the team has existing Jest expertise and a Jest-based monorepo. Not applicable here. |
| Resend | Nodemailer + Zoho SMTP | If Zoho Mail is already provisioned and team prefers zero new services. Loses JSX templates. |
| Playwright | Cypress | Cypress is fine but Playwright has better parallelization and simpler Docker/CI setup. |
| GitHub Actions | CircleCI / Bitbucket Pipelines | Only if repo moves off GitHub. |
| Vercel | Railway / Render | If client needs custom VPS, Cloudflare Workers, or cost reduction at significant scale. |

---

## What NOT to Add at Launch

| Avoid | Why | If Needed Later |
|-------|-----|-----------------|
| Stripe / payment processing | Explicitly out of scope per PROJECT.md | Add when booking model is finalized |
| Storybook | High setup cost, low value pre-launch for a content site | Add if component library grows to 30+ components |
| OpenTelemetry / Sentry | Useful but adds complexity; launch with GA4 first | Add Sentry after first production incidents |
| tRPC | Overkill for a handful of API routes | Only if API surface grows significantly |
| Prisma / database | No user accounts, no persistent data outside Sanity | Add with user auth if needed |
| next-auth / Auth.js | No user authentication in v1 scope | Add when user accounts are needed |
| Redis / upstash | Not needed — ISR + CDN handles caching | Add if API routes become a bottleneck |
| Zustand / Jotai | No complex client state needed | Simple React state + URL params are sufficient |

---

## Sources

- package.json + .planning/codebase/STACK.md — exact current versions verified
- .planning/codebase/INTEGRATIONS.md — Zoho CRM status, existing API routes
- .planning/PROJECT.md — scope boundaries (no payments, no auth, booking model TBD)
- Vitest docs (vitest.dev) — React 19 compatibility confirmed in v3.x
- @testing-library/react changelog — v16 is the React 19 release
- Resend docs (resend.com/docs) — Next.js App Router integration pattern
- Playwright docs — `webServer` config for Next.js

---

*Stack research for: Vietnam travel agency launch additions*
*Researched: 2026-03-22*
