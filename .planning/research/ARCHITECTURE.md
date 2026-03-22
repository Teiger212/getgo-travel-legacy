# Architecture Research

**Domain:** New feature integration — Packages, Booking/Inquiry, Contact Form backend
**Researched:** 2026-03-22
**Confidence:** HIGH (based on direct codebase analysis)

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        Presentation Layer                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ packages │  │ booking/ │  │ contact  │  │ cruises / tours  │  │
│  │ /page    │  │ inquiry  │  │ /page    │  │ (existing)       │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────────┬─────────┘  │
│       │              │             │                  │            │
├───────┴──────────────┴─────────────┴──────────────────┴───────────┤
│                     Server Action Layer                            │
│  ┌────────────────┐  ┌──────────────────────────────────────────┐  │
│  │ fetchPackages()│  │ submitInquiry() / submitContact()        │  │
│  │ (like tours)   │  │ → validate → email/CRM → response        │  │
│  └────────┬───────┘  └──────────────────┬───────────────────────┘  │
│           │                             │                           │
├───────────┴─────────────────────────────┴───────────────────────── ┤
│                       Data Layer                                    │
│  ┌──────────────┐  ┌─────────────────┐  ┌─────────────────────┐    │
│  │ Sanity CMS   │  │ Email (Nodemailer│  │ Zoho CRM            │    │
│  │ (packages)   │  │ or Resend)       │  │ (env vars exist)    │    │
│  └──────────────┘  └─────────────────┘  └─────────────────────┘    │
└──────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| Package page/list | Display paginated package cards, filtering | Server component, like `tours/page.tsx` |
| Package detail | Full package content + inquiry CTA | Server component, like `tours/[slug]/page.tsx` |
| InquiryForm | Capture traveler interest for a specific product | Client component with react-hook-form |
| ContactForm | General contact / free-form message | Client component with react-hook-form |
| Package schema | Sanity content type with translations | `package.ts` + `package-translation.ts` |
| Submit API route | Handle form POST, validate, dispatch | `api/contact/route.ts` or server action |
| ProductCard | Shared display card for cruise/tour/package | Already exists — extend with package href |

## Recommended Project Structure

New files to add (relative to `src/`):

```
src/
├── app/
│   └── [locale]/
│       └── (site)/
│           └── packages/
│               ├── page.tsx              # Package listing (paginated like tours)
│               ├── actions.ts            # fetchPackages() server action
│               └── [slug]/
│                   ├── page.tsx          # Package detail
│                   └── loading.tsx       # Skeleton loader
│
├── app/
│   └── api/
│       └── contact/
│           └── route.ts                  # POST handler: validate + email + CRM
│
├── components/
│   └── package/
│       └── package-grid.tsx              # Paginated package grid (clone of tour-grid)
│   └── shared/
│       └── inquiry-form.tsx              # Reusable inline inquiry form (cruise + tour + package)
│
├── sanity/
│   └── schemas/
│       ├── package.ts                    # Parent doc: slug, price, duration, region, mainImage
│       └── package-translation.ts        # Child: name, description, highlights, itinerary, seo
│
└── messages/
    └── {locale}.json                     # Add "packages" namespace to all 5 files
```

### Structure Rationale

- **`packages/` mirrors `tours/`:** Same pattern — server component page, server action for pagination, `[slug]` detail. Reuse `ProductCard` and `StaggerGrid`.
- **`api/contact/route.ts`:** Form submissions must go through a Route Handler (not a Server Action) to support external HTTP clients and proper HTTP status codes. Server Actions are fine for internal form mutation but an API route is simpler to test and debug.
- **`components/shared/inquiry-form.tsx`:** A single form component used from cruise detail, tour detail, and package detail avoids duplication and centralizes validation logic.
- **`package/` component dir:** Follows the `cruise/` and `tour/` pattern. Start minimal — just `package-grid.tsx`. A dedicated `package-card.tsx` is only needed if packages diverge meaningfully from `ProductCard`.

## Architectural Patterns

### Pattern 1: Parent + Translation Child (Sanity schema)

**What:** A parent document holds locale-neutral fields (slug, price, images, booleans). A sibling `*Translation` document holds locale-specific content (name, description, itinerary). GROQ uses `coalesce()` to fall back to English.

**When to use:** Every new content type that needs 5-locale support.

**Trade-offs:** Clean separation, language fallback built in. Slight overhead of two documents per item in Studio.

**Example:**
```typescript
// package.ts — locale-neutral
defineField({ name: "slug", type: "slug" })
defineField({ name: "price", type: "number" })
defineField({ name: "region", type: "string" })

// package-translation.ts — locale-specific
defineField({ name: "package", type: "reference", to: [{ type: "package" }] })
defineField({ name: "language", type: "string" })
defineField({ name: "name", type: "string" })
defineField({ name: "description", type: "text" })
```

### Pattern 2: Server Action for Paginated Fetch

**What:** A `"use server"` file co-located with the page exports an async function that calls `sanityFetch()`. Client components call this action for load-more / filter operations.

**When to use:** Any listing page with pagination or client-driven filtering (tours model is the reference).

**Trade-offs:** Avoids duplicating fetch logic between server and client. Tight coupling to the page — if packages listing needs region filtering too, add it here following `fetchTours()`.

**Example:**
```typescript
// packages/actions.ts
"use server"
export async function fetchPackages(start: number, end: number, locale: string, region?: string) {
  // mirrors fetchTours() in tours/actions.ts
}
```

### Pattern 3: Route Handler for Form Submission

**What:** A Next.js Route Handler (`api/contact/route.ts`) receives POST requests, validates with Zod, dispatches email and/or CRM, returns JSON.

**When to use:** Any form that needs server-side processing — contact form, product inquiry.

**Trade-offs:** Decoupled from React rendering; testable with curl or fetch. Requires client component to handle submit state (loading, error, success toast). Alternative is a Server Action, but Route Handlers are simpler to wire up email libraries to.

**Example:**
```typescript
// api/contact/route.ts
export async function POST(request: Request) {
  const body = await request.json()
  const parsed = contactSchema.safeParse(body)
  if (!parsed.success) return Response.json({ error: "Invalid" }, { status: 400 })

  await sendEmail(parsed.data)      // Nodemailer / Resend
  await pushToZohoCRM(parsed.data)  // optional, non-blocking

  return Response.json({ success: true })
}
```

### Pattern 4: Shared ProductCard for Multi-Product Type

**What:** `ProductCard` in `components/shared/` already accepts a generic `href` prop. Packages can reuse it directly by passing `href="/packages"`.

**When to use:** Any product type that shares the same card UI (name, image, duration, price, rating, description, CTA button).

**Trade-offs:** If package cards need substantially different layout (e.g., multi-destination route display), create a dedicated `PackageCard`. Default to reuse first.

## Data Flow

### Package Content Fetch

```
User visits /packages
    ↓
packages/page.tsx (server component)
    ↓
fetchPackages(0, 23, locale)  [server action]
    ↓
sanityFetch<SanityPackage[]>({ query: PACKAGES_QUERY, params: { language }, tags: ["package"] })
    ↓
Sanity API → coalesce(packageTranslation[locale], packageTranslation["en"])
    ↓
map SanityPackage[] → PackageCardData[]
    ↓
<PackageGrid initialPackages={...} /> (client component handles infinite scroll)
```

### Form Submission Flow

```
User fills InquiryForm / ContactForm (client component)
    ↓
onSubmit → fetch("/api/contact", { method: "POST", body: JSON.stringify(fields) })
    ↓
api/contact/route.ts → Zod validate
    ↓
    ├── sendEmail() → Nodemailer/Resend → team inbox
    └── pushToZohoCRM() → Zoho API (env vars already configured)
    ↓
200 OK → toast("Message sent") via sonner
400/500 → toast("Something went wrong")
```

### Key Data Flows

1. **Packages → sanityFetch → ProductCard:** Identical to tours. Packages inherit the full ISR + draft mode support from `sanityFetch()` with `tags: ["package"]`.
2. **InquiryForm context:** The form needs to know which product it's attached to (name, slug, type). Pass as props: `{ productName, productSlug, productType: "package" | "tour" | "cruise" }`. These become hidden fields in the POST body.
3. **Contact form state:** The contact page (`contact/page.tsx`) is currently a static server component. To wire up the form, extract the `<form>` into a `ContactForm` client component. The page stays server (fetches site settings), passes them down to the client form.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Sanity CMS | `sanityFetch()` + GROQ + ISR tags | Add `package` tag; register schema in `schemas/index.ts` |
| Email | Route Handler → Nodemailer (smtp) or Resend (HTTP) | Resend preferred — simpler setup, better DX, free tier |
| Zoho CRM | Route Handler → Zoho REST API | Env vars exist. Do async/non-blocking so email isn't delayed by CRM timeout |
| Sanity Studio | Register `package` + `packageTranslation` schemas | Appears in Studio sidebar automatically after registration |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `packages/page.tsx` ↔ `package-grid.tsx` | Props: `initialPackages`, `totalCount`, `locale` | Server passes initial data; client handles infinite scroll |
| `[slug]/page.tsx` ↔ `inquiry-form.tsx` | Props: product name/slug/type | Form is client component nested in server detail page |
| `inquiry-form.tsx` ↔ `api/contact/route.ts` | fetch POST JSON | Standard fetch, no special coupling |
| `contact/page.tsx` ↔ `contact-form.tsx` (new) | Props: none needed (form is self-contained) | Page handles metadata + layout; form handles state |
| Package schema ↔ existing `regions.ts` | `region` field value must match region keys in `src/data/regions.ts` | Packages use same 11-region taxonomy as tours |

## Build Order (Dependency-Aware)

Ordered by dependency — earlier items unblock later ones.

1. **Sanity package schema** (`package.ts`, `package-translation.ts`, register in `schemas/index.ts`) — blocks everything else.
2. **TypeScript types** (`SanityPackage` in `sanity/types.ts`) — blocks query writing and page building.
3. **GROQ queries** (`PACKAGES_QUERY`, `PACKAGE_BY_SLUG_QUERY`, slugs query in `queries.ts`) — blocks server actions and pages.
4. **packages/actions.ts** (`fetchPackages()` server action) — blocks the listing page.
5. **`packages/page.tsx`** + **`package-grid.tsx`** (listing) — usable immediately after #4; ProductCard is already available.
6. **`packages/[slug]/page.tsx`** (detail) — independent of #5; can be built in parallel.
7. **Translation keys** (add `packages` namespace to all 5 `messages/*.json`) — needed before any translated text renders.
8. **`api/contact/route.ts`** (form backend) — independent of packages work; can start anytime.
9. **`ContactForm` client component** (extract from `contact/page.tsx`) — depends on #8 being ready to wire up.
10. **`inquiry-form.tsx`** (shared inline form) — can reuse `api/contact/route.ts` from #8; embed in detail pages last.

## Anti-Patterns

### Anti-Pattern 1: Creating a Separate `PackageCard` When `ProductCard` Suffices

**What people do:** Build a bespoke card for packages because it's a "different product type."
**Why it's wrong:** `ProductCard` already accepts `href`, `meta`, and all required fields. Creating a duplicate adds maintenance burden and visual inconsistency.
**Do this instead:** Use `ProductCard` with `href="/packages"`. Add a `meta` slot if you need to show additional package-specific metadata (e.g., number of destinations). Only create `PackageCard` if the layout genuinely cannot be expressed through `ProductCard` props.

### Anti-Pattern 2: Submitting Forms via Server Actions Without Loading/Error State

**What people do:** Wire the contact form `action=` to a Server Action and skip client-side state.
**Why it's wrong:** No way to show loading spinners, toast notifications on success, or inline error messages without client state. The existing `sonner` (toast) component and shadcn `form.tsx` primitive require a client component.
**Do this instead:** Extract the form into a client component. Use `useState` for submission state. Call the Route Handler (or Server Action with `useFormState`) and trigger `toast()` from `sonner` on success/failure.

### Anti-Pattern 3: Per-Locale Package Documents (Old Blog Pattern)

**What people do:** Create one Sanity document per locale per package, like the legacy `blogPost` schema.
**Why it's wrong:** Hard to keep locales in sync; no language fallback; Studio UX is poor (5 documents that look identical).
**Do this instead:** Follow the parent+child translation pattern used by `cruise`, `tour`, `teamMember`, and `testimonial`. The `blogPost` migration exists specifically to fix this mistake.

### Anti-Pattern 4: Blocking Email on CRM Submission

**What people do:** `await emailClient.send(); await zohoClient.createLead();` sequentially.
**Why it's wrong:** If Zoho is slow or unavailable, the traveler waits or gets an error even though the email was sent fine.
**Do this instead:** Fire email first, await it (it's user-critical). Fire CRM call with `void pushToZohoCRM(data)` — non-blocking. Log CRM errors server-side but don't surface them to the user.

## Sources

- Direct codebase analysis: `src/sanity/schemas/tour.ts`, `src/sanity/schemas/cruise.ts` (parent+child pattern)
- `src/app/[locale]/(site)/tours/actions.ts` (server action pagination model)
- `src/components/shared/product-card.tsx` (shared card interface)
- `src/app/[locale]/(site)/contact/page.tsx` (current form layout — not yet wired)
- `src/sanity/lib/queries.ts` (GROQ coalesce pattern for translations)
- `.planning/PROJECT.md` (Zoho CRM env vars confirmed; booking model TBD)

---
*Architecture research for: GetGo Travel — packages, booking/inquiry, form backend integration*
*Researched: 2026-03-22*
