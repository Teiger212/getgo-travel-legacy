---
phase: 27-shortlist-capture-nurture
plan: "02"
subsystem: shortlist-ui
tags: [shortlist, ui, components, i18n, accessibility, honeypot]
dependency_graph:
  requires:
    - 27-01 (storage module, schemas, translation namespace, nurtureJob schema, sendShortlistEmailAction stub)
  provides:
    - src/hooks/use-shortlist.ts (useShortlist hook)
    - src/components/shortlist/save-button.tsx (<SaveButton surface="card"|"detail" />)
    - src/components/shortlist/shortlist-badge.tsx (<ShortlistBadge />)
    - src/components/shortlist/shortlist-drawer.tsx (<ShortlistDrawer />)
    - src/components/shortlist/shortlist-email-form.tsx (<ShortlistEmailForm />)
    - src/components/shortlist/detail-save-cta.tsx (client wrapper for server detail pages)
    - src/app/api/shortlist/resolve/route.ts (GET with 50-ID hard cap)
  affects:
    - src/components/shared/product-card.tsx (SaveButton slot)
    - src/components/layout/header.tsx (ShortlistBadge slot)
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx (DetailSaveCta slot)
    - src/app/[locale]/(site)/tours/[slug]/page.tsx (DetailSaveCta slot)
tech_stack:
  patterns:
    - "react-hook-form + zodResolver with native <input type=checkbox> for consent (Radix Checkbox incompatible with register())"
    - "Honeypot 'website' field in absolute -left-[9999px] wrapper, aria-hidden=true, tabIndex=-1"
    - "Hidden submittedAt numeric timestamp anchored via useRef at mount time"
    - "preventDefault + stopPropagation on SaveButton to prevent parent <Link> navigation"
    - "GROQ coalesce translation fallback in resolve API (cruise vs tour select())"
    - "useEffect cancellation flag in drawer fetch to prevent stale setState after unmount"
    - "Suspense-style hydration guard on ShortlistBadge (hidden count until hydrated)"
key_files:
  created:
    - src/hooks/use-shortlist.ts
    - src/hooks/use-shortlist.test.tsx
    - src/components/shortlist/save-button.tsx
    - src/components/shortlist/save-button.test.tsx
    - src/components/shortlist/shortlist-drawer.tsx
    - src/components/shortlist/shortlist-drawer.test.tsx
    - src/components/shortlist/shortlist-badge.tsx
    - src/components/shortlist/shortlist-email-form.tsx
    - src/components/shortlist/shortlist-email-form.test.tsx
    - src/components/shortlist/detail-save-cta.tsx
    - src/app/api/shortlist/resolve/route.ts
    - e2e/shortlist-save.spec.ts
    - e2e/shortlist-persistence.spec.ts
  modified:
    - src/components/shared/product-card.tsx
    - src/components/layout/header.tsx
    - src/app/[locale]/(site)/cruises/[slug]/page.tsx
    - src/app/[locale]/(site)/tours/[slug]/page.tsx
    - src/lib/sanity-mappers.ts
decisions:
  - "Native <input type=checkbox> instead of shadcn Checkbox — Radix variant doesn't compose with react-hook-form register(); plan explicitly allowed this tradeoff"
  - "DetailSaveCta as a client wrapper around SaveButton so server detail pages stay server components"
  - "Resolve API mounts at /api/shortlist/resolve (GET) — query param ids + lang; enforces 50-ID cap server-side in addition to client MAX_ITEMS"
  - "Drawer resets showForm on close so reopening returns to the items view"
  - "ShortlistBadge defers count render until hydrated=true to avoid hydration flash"
  - "Used <img> with biome-ignore for thumbnail rendering in drawer — Sanity image URLs vary per request and Next/Image would force runtime optimization overhead on a rarely-opened panel"
metrics:
  tasks_completed: 3
  tasks_total: 4
  tasks_remaining: 1
  files_created: 13
  files_modified: 5
  tests_added: 25
  tests_green: "41/41 (shortlist + storage + i18n parity)"
---

# Phase 27 Plan 02: Shortlist UI Summary

Shipped the complete client-side shortlist UX layer: save affordances on product cards and detail pages, header badge, drawer with item resolution via a capped API, and an email capture form with honeypot + timing defense. All implementation sits on top of Plan 01's storage and schema foundation; Plan 03 will replace the `sendShortlistEmailAction` stub with the real Resend-powered send path.

## Commits

| Hash | Message |
|------|---------|
| caa594a | test(27-02): add failing tests for useShortlist hook and SaveButton |
| 443cdba | feat(27-02): add useShortlist hook and SaveButton on ProductCard |
| 4056393 | test(27-02): add failing tests for ShortlistDrawer |
| b96b006 | merge: wave 2 plan 27-02 partial (tasks 1-2 complete, timed out) |
| 846df45 | feat(27-02): ShortlistDrawer, badge, detail CTAs, resolve API |
| 7068aea | test(27-02): add behavior tests for ShortlistEmailForm |

## Test Coverage

- `src/hooks/use-shortlist.test.tsx` — 6 tests (hydration, toggle, remove, clear, isSaved, count)
- `src/components/shortlist/save-button.test.tsx` — 5 tests (card/detail surfaces, aria-pressed, preventDefault, aria-label localization)
- `src/components/shortlist/shortlist-drawer.test.tsx` — 6 tests (empty state, render items with locale-correct links, remove, email CTA enabled, reveals form, open/close)
- `src/components/shortlist/shortlist-email-form.test.tsx` — 8 tests (field rendering, consent gates submit, invalid email gates submit, success + onSuccess, invalid_email error, transient error + replyTo fallback, numeric submittedAt, honeypot visually hidden)
- Plus 16 carry-over storage + i18n parity tests from Plan 01

41/41 tests green. `pnpm exec tsc --noEmit` clean.

## Threat Mitigations Applied

| Threat | Mitigation |
|--------|-----------|
| T-27-04 Unbounded resolve abuse | Hard cap of 50 IDs in `src/app/api/shortlist/resolve/route.ts` before GROQ fetch. Returns only public product fields (name, slug, image, price). |
| T-27-05 Bot form submissions | Honeypot `website` field wrapped in `absolute -left-[9999px]` + `aria-hidden="true"` + `tabIndex={-1}` + `autoComplete="off"`. Hidden `submittedAt` numeric timestamp anchored at mount — consumed server-side in Plan 03 for ≥1500ms timing check. |
| T-27-06 Save click hijacks card navigation | `preventDefault` + `stopPropagation` + explicit `type="button"` on SaveButton; tested via save-button.test.tsx. |

## API Contract

### `GET /api/shortlist/resolve`
**Query params:** `ids` (comma-separated, max 50), `lang` (optional, defaults to "en")

**Response:** `{ items: Array<{ _id, _type, slug: { current }, name, price, imageUrl }> }`

Requests with `ids.length > 50` are truncated to the first 50 IDs server-side. Unknown IDs are silently dropped (not returned). Names use `coalesce(translation, en-translation, internalName)` per product type.

## Known Stubs

| Stub | File | Line | Reason |
|------|------|------|--------|
| sendShortlistEmailAction returns `{ success: false, error: "not_implemented", code: "persistent" }` | src/app/actions/shortlist.ts | 17 | Plan 01 stub — Plan 03 replaces with Resend SDK + Sanity nurtureJob persistence. The drawer's form renders and submits; the user sees the generic error copy until Plan 03 ships. |

## Deviations from Plan

### Auto-fixed

**1. [Rule 2 - Component compatibility] Native `<input type="checkbox">` instead of shadcn Checkbox**
- **Found during:** Task 3 — Radix Checkbox primitive doesn't compose with `register()`; it uses `onCheckedChange` with a ref API rather than a standard change event.
- **Fix:** Used a native `<input type="checkbox">` with Tailwind utility classes. Plan explicitly allowed pragmatic tradeoffs here: "pick whichever passes the tests."
- **Files:** src/components/shortlist/shortlist-email-form.tsx

**2. [Rule 1 - Import mismatch] Sanity client exported as `client`, not `sanityClient`**
- **Found during:** Task 2 — plan text referenced `sanityClient`, but the existing module exports `client` + `isSanityConfigured`.
- **Fix:** Used the actual export name. Aligned with the same fix made in Plan 01.
- **Files:** src/app/api/shortlist/resolve/route.ts

### Notable design choices

**Drawer thumbnail uses native `<img>`.** The drawer opens on demand with a small handful of items; routing these through Next.js image optimization adds latency on a panel that's rarely hot. A biome-ignore explains the deviation in-file.

**DetailSaveCta wrapper.** Server detail pages don't know about client state. Adding a thin `"use client"` wrapper (`detail-save-cta.tsx`) lets the server compose product props without turning the whole detail page into a client component.

## Task 4 Status: Paused for Human Verification

Tasks 1–3 complete and committed. Task 4 is a human checkpoint and requires running the dev server to verify:

1. Save affordance on `/cruises` + `/tours` cards doesn't navigate the parent Link
2. Detail-page Save CTA renders prominently on both `/cruises/[slug]` and `/tours/[slug]`
3. Header badge + drawer open, remove, and email-me-my-shortlist flow
4. Consent gating: submit disabled until consent checkbox checked
5. Localization on `/vi/cruises` (aria-label + drawer + consent copy)
6. Keyboard navigation reaches save buttons with visible focus ring
7. No console errors, no Biome warnings

When the reviewer signs off, mark Task 4 complete and proceed to Plan 27-03.

## Self-Check

- All 13 created files verified on disk
- All 6 commits verified in git history
- Type check: PASS
- Shortlist + storage + i18n test suites: 41/41 GREEN
- Biome: formatting applied to all new files via pre-commit hook
