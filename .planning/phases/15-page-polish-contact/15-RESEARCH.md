# Phase 15: Page Polish — Contact - Research

**Researched:** 2026-04-03
**Domain:** React Hook Form validation UX, email validation, mobile layout, form interaction polish
**Confidence:** HIGH

## Summary

The contact page is already functional with react-hook-form + zod + zodResolver correctly wired. The work is refinement: validation mode change (onBlur + reValidateMode onChange), email verification in the server action, mobile layout reordering (channels above form), sidebar visual cleanup (remove Card wrappers), and collapsible office details on mobile.

All locked decisions are implementable with existing dependencies — no new packages except `@emailcheck/email-validator-js` (confirmed available on npm at 3.4.3). The current form uses mode default (onSubmit), so switching to `mode: "onBlur"` + `reValidateMode: "onChange"` requires only a `useForm` config change. No architectural rework.

The flex-col gap pattern (D-08) is already established in Phase 14 About page: `<div className="mt-16 flex flex-col gap-16 sm:gap-24">` as the outer section wrapper.

**Primary recommendation:** Split into two tasks — (1) form UX changes (validation mode, email verification, error banner, submit state) and (2) layout/visual changes (mobile channels reorder, sidebar Card removal, collapsible office details, spacing normalization).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Validation triggers on blur + on change after first error (react-hook-form `mode: "onBlur"` with `reValidateMode: "onChange"`)
- **D-02:** Validation errors appear inline below field with red ring on input (current pattern, keep as-is)
- **D-03:** Add email verification in `sendContactEmail` server action using `@emailcheck/email-validator-js` — free, no API key, checks MX records + disposable email detection (~2000 providers). Catches typo domains (`@gmial.com`) and throwaway emails (Mailinator, Guerrilla). Skip SMTP mailbox check (unreliable — Gmail/Outlook always return "ok"). Fail open — if DNS lookup fails, allow submission anyway.
- **D-04:** Channels (WhatsApp, Zalo, Call, Email) move ABOVE the form on mobile — travelers prefer chat, should be the first thing they see
- **D-05:** Office details (address, hours) collapsible on mobile, but Google Maps embed stays always visible (no accordion for map)
- **D-06:** On desktop, current sidebar layout stays (form left 2/3, sidebar right 1/3)
- **D-07:** Remove Card wrapper from sidebar content — render channels, office details, and map without card chrome. Keep Card wrapper on the form only.
- **D-08:** Apply parent `flex-col gap` spacing pattern (established in Phase 14 About page)
- **D-09:** Success state: inline replacement with checkmark + message (current behavior). No confetti, no redirect. Clean and simple.
- **D-10:** Error state: inline banner above form with retry. Preserve form data so user doesn't retype.

### Claude's Discretion
- Submit button micro-interactions (loading spinner, disabled state styling)
- Focus ring styling and tab order
- Spacing/typography refinements

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope
</user_constraints>

---

## Standard Stack

### Core (already installed)
| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| react-hook-form | 7.71.2 | Form state + validation | Already wired in contact-form.tsx |
| @hookform/resolvers | 5.2.2 | zodResolver bridge | Already imported |
| zod | 4.3.6 | Schema validation | contactSchema already exists |
| @emailcheck/email-validator-js | 3.4.3 | MX + disposable email check | **Not yet installed** |
| shadcn/ui Collapsible | (via Radix) | Mobile accordion for office details | May need to add if not present |

### Installation Required
```bash
pnpm add @emailcheck/email-validator-js
```

**Version verification:** `@emailcheck/email-validator-js@3.4.3` confirmed on npm registry (2026-04-03). Description: "Advanced email validation with MX records, SMTP verification, disposable email detection, batch processing, and caching."

---

## Architecture Patterns

### D-01: Validation Mode Change
**Current:** `useForm` with default config (validates on submit only)
**Target:** `mode: "onBlur"` with `reValidateMode: "onChange"`

```typescript
// src/app/[locale]/(site)/contact/contact-form.tsx
const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactFormData>({
  resolver: zodResolver(contactSchema),
  mode: "onBlur",          // validate when field loses focus
  reValidateMode: "onChange", // re-validate while typing after first error
  defaultValues: { ... },
})
```

Source: react-hook-form docs — `mode` and `reValidateMode` are top-level `useForm` config options.

### D-02: Red Ring on Error (already correct)
The current pattern renders `{errors.name && <p className="text-destructive text-sm mt-1">...}` below each field. The ring requires adding `aria-invalid` or a conditional class to the Input. shadcn/ui Input passes through all HTML props, so:

```typescript
<Input
  id="email"
  {...register("email")}
  aria-invalid={!!errors.email}
  className={errors.email ? "border-destructive" : ""}
/>
```

Or use `cn()`:
```typescript
className={cn(errors.email && "border-destructive focus-visible:ring-destructive")}
```

### D-03: Email Verification in Server Action
`@emailcheck/email-validator-js` API (from npm description — production-ready with TypeScript support):

```typescript
// src/app/actions/contact.ts
"use server"
import { validateEmail } from "@emailcheck/email-validator-js"
import { contactSchema } from "@/lib/schemas/contact"

export async function sendContactEmail(data: unknown) {
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) {
    return { success: false as const, error: "Invalid form data" }
  }

  // Email verification: MX + disposable check, fail open
  try {
    const emailResult = await validateEmail(parsed.data.email)
    if (!emailResult.valid) {
      return { success: false as const, error: "invalid_email" }
    }
  } catch {
    // DNS lookup failed — fail open, allow submission
  }

  // ... rest of submission logic
}
```

**Fail-open pattern:** Any error from the validation call (network, DNS timeout) must be caught and treated as "allow". The server action must never throw from the email check.

**Important:** The exact API surface of `@emailcheck/email-validator-js` v3.4.3 needs verification at implementation time. The package exports a validation function — verify the exact import path and return shape from the installed package's TypeScript types or README.

### D-04 + D-07: Mobile Layout — Channels Above Form

Current layout: `lg:grid-cols-3` with form at `lg:col-span-2`. The sidebar contains: channels card → office details → map. On mobile this renders: form first, then sidebar below.

**Target mobile order:** channels → form → office details → map

Approach: Use CSS `order` with a mobile-only breakpoint, or restructure into explicit mobile/desktop sections. The cleaner approach is CSS order:

```tsx
{/* Page content wrapper */}
<div className="mt-12 flex flex-col gap-8 lg:grid lg:grid-cols-3 lg:gap-14">
  {/* Channels — appears first on mobile (order-1), sidebar position on desktop */}
  <div className="order-1 lg:order-2 lg:row-start-1">
    {/* channels content */}
  </div>
  
  {/* Form — appears second on mobile (order-2), left 2/3 on desktop */}
  <div className="order-2 lg:order-1 lg:col-span-2 lg:row-start-1">
    <Card>...</Card>
  </div>
  
  {/* Office details + map — appears last on mobile (order-3) */}
  <div className="order-3 lg:order-2 lg:row-start-2">
    {/* office details + map */}
  </div>
</div>
```

**Simpler alternative:** Keep the current grid but use a "mobile channels" duplicate that's `lg:hidden` above the form, and hide the sidebar channels on mobile. Avoids grid order complexity.

**Recommended (simpler):** Render channels twice — once above form (mobile only: `block lg:hidden`) and once in sidebar (desktop only: `hidden lg:block`). No grid reordering needed, no CSS order complexity.

### D-05: Collapsible Office Details on Mobile

Use shadcn/ui `Collapsible` (already in the component library via Radix):

```tsx
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

// Mobile: collapsible wrapper
// Desktop: always visible
```

Pattern:
```tsx
<div className="block lg:hidden">
  <Collapsible>
    <CollapsibleTrigger className="flex w-full items-center justify-between">
      <span className="text-sm font-medium">{t("officeDetails")}</span>
      <ChevronDown className="size-4" />
    </CollapsibleTrigger>
    <CollapsibleContent>
      {/* address + hours */}
    </CollapsibleContent>
  </Collapsible>
</div>
<div className="hidden lg:block space-y-4">
  {/* always visible on desktop */}
</div>
```

Map is always visible — rendered outside the Collapsible in both mobile and desktop sections.

### D-08: Flex-Col Gap Pattern (from Phase 14 About page)

The About page uses:
```tsx
<div className="mt-16 flex flex-col gap-16 sm:gap-24">
```

For the contact page sidebar, apply the same pattern to the sidebar content stack:
```tsx
<div className="flex flex-col gap-6">
  {/* channels */}
  {/* office details */}
  {/* map */}
</div>
```

This replaces the current `space-y-6` with `flex flex-col gap-6` (functionally equivalent but consistent with established pattern).

### D-09: Inline Success State (already implemented)

Current implementation is correct — `isSubmitted` state renders a success card in place of the form. No changes needed unless visual refinement is required (covered by Claude's discretion).

### D-10: Error Banner with Retry, Preserve Form Data

**Current behavior:** `submitError` flag renders an inline error div above the form fields. Form data is already preserved (no reset on error). The current implementation is partially correct — it shows the error but the "retry" pattern needs verification.

Current code:
```tsx
{submitError && (
  <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4">
    <p className="text-sm text-destructive">{t("messageSentError")}</p>
  </div>
)}
```

Enhancement: Add a retry button or note inside the error banner, and ensure the banner appears above the submit button (not just above the fields). The form data is already preserved because `reset()` is only called on `result.success`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Email MX check | Custom DNS lookup | `@emailcheck/email-validator-js` | Handles disposable list (~2000 providers), MX DNS, timeout handling |
| Collapsible section | Custom show/hide state | shadcn/ui `Collapsible` | Radix primitive with correct ARIA (aria-expanded, region) |
| Validation mode | Custom blur/change handlers | react-hook-form `mode` + `reValidateMode` config | Single config option, no manual event handling |
| Input error ring | Custom CSS class logic | shadcn/ui Input `aria-invalid` or `cn()` conditional class | Consistent with design system |

---

## Common Pitfalls

### Pitfall 1: form reset() on error
**What goes wrong:** Calling `reset()` in the error branch clears user-typed data — traveler has to retype their message.
**Current state:** Already correct — `reset()` is only in the success branch. Do not move it.
**Warning signs:** If `reset()` is called in the else branch.

### Pitfall 2: @emailcheck API surface
**What goes wrong:** The exact export name and return type of `@emailcheck/email-validator-js` v3.4.3 differs from assumed. The npm description says "Production-ready with TypeScript support" but the exact import path needs to be verified from the installed package.
**How to avoid:** After `pnpm add`, read the package's index.d.ts or README before using. Fail open on any unexpected result shape.
**Confidence:** LOW — API surface is unverified; verify at implementation time.

### Pitfall 3: CSS order vs DOM order on mobile
**What goes wrong:** Using CSS `order` to reorder grid items puts channels first visually but last in DOM — screen readers and tab order follow DOM order. For this project, SEO accessibility (not WCAG) is the priority, so visual reorder via CSS `order` is acceptable. However, the duplicate-render approach (render channels twice with responsive show/hide) ensures DOM order matches visual order.
**Recommendation:** Use the duplicate-render pattern for simplicity.

### Pitfall 4: Collapsible import path
**What goes wrong:** shadcn/ui `Collapsible` may not be installed as a component file yet (it's a Radix primitive that requires shadcn to scaffold it). Check `src/components/ui/collapsible.tsx` exists.
**How to avoid:** Check existence before planning its use. If missing, plan a Wave 0 scaffold step.

### Pitfall 5: react-hook-form mode change affects validation error messages
**What goes wrong:** Switching to `mode: "onBlur"` means errors don't show on initial render or before first interaction. Existing E2E tests expect errors visible after clicking submit without filling fields — this behavior is preserved because `handleSubmit` always runs full validation before submission regardless of mode.
**How to avoid:** Existing E2E tests should still pass. Verify: the test `"shows validation errors on empty submission"` clicks submit then checks errors — this path still triggers validation.

---

## Code Examples

### useForm mode config
```typescript
// Source: react-hook-form docs (useForm API)
const form = useForm<ContactFormData>({
  resolver: zodResolver(contactSchema),
  mode: "onBlur",
  reValidateMode: "onChange",
  defaultValues: { ... },
})
```

### Input with error ring
```typescript
// Pattern: conditional border-destructive via cn()
<Input
  id="email"
  type="email"
  {...register("email")}
  className={cn(errors.email && "border-destructive focus-visible:ring-destructive")}
/>
```

### Error banner (D-10 enhancement)
```tsx
{submitError && (
  <div
    role="alert"
    className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-4"
  >
    <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
    <div className="flex-1">
      <p className="text-sm text-destructive">{t("messageSentError")}</p>
    </div>
  </div>
)}
```

### Channels mobile duplicate pattern
```tsx
{/* Mobile-only channels strip above form */}
<div className="block lg:hidden">
  <ChannelButtons ... />
</div>

{/* Form */}
<FadeIn direction="up" delay={0.1} className="lg:col-span-2">
  <Card>...</Card>
</FadeIn>

{/* Sidebar: channels hidden on mobile (already shown above), visible desktop */}
<FadeIn direction="left" delay={0.2} className="flex flex-col gap-6">
  <div className="hidden lg:block">
    <ChannelButtons ... />
  </div>
  {/* office details, map */}
</FadeIn>
```

---

## Existing Code Audit

### What's already correct and should NOT change
- Success state (D-09): inline checkmark + message, "Send another" button — correct
- Form data preservation on error — `reset()` only on success
- `sendContactEmail` server action: correct stub structure, just needs email check added
- Channel icons and hrefs: correctly built from siteSettings
- Suspense skeleton: correct structure matches real form layout
- `privacyNote` placement: inside CardContent, after form — keep

### What needs changing
1. `useForm` config: add `mode: "onBlur"`, `reValidateMode: "onChange"`
2. Input elements: add error ring classes when `errors.field` exists
3. `sendContactEmail`: add `@emailcheck/email-validator-js` check (fail open)
4. Layout: channels above form on mobile (duplicate render or CSS order)
5. Sidebar: remove `<Card>` wrapper from channels section — render as bare div
6. Office details: collapsible on mobile via shadcn Collapsible
7. Parent container: `space-y-6` → `flex flex-col gap-6` (D-08 pattern)
8. Error banner: add `role="alert"` and icon (currently plain div)

### Translation keys needed
Current `contact` namespace in `en.json` covers all existing strings. New keys needed:
- `officeDetails` — label for the collapsible trigger on mobile (e.g., "Office Details")
- If the error message needs i18n update for retry hint: existing `messageSentError` key is sufficient

---

## Environment Availability

Step 2.6: No external services required. All changes are code/config within the existing Next.js app.

| Dependency | Available | Notes |
|------------|-----------|-------|
| react-hook-form | ✓ 7.71.2 | Installed |
| zod | ✓ 4.3.6 | Installed |
| @hookform/resolvers | ✓ 5.2.2 | Installed |
| shadcn/ui Collapsible | Needs check | Verify `src/components/ui/collapsible.tsx` |
| @emailcheck/email-validator-js | ✗ (not installed) | `pnpm add @emailcheck/email-validator-js` |

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Playwright 1.58.2 |
| Config file | `playwright.config.ts` |
| Quick run command | `pnpm exec playwright test e2e/contact-form.spec.ts` |
| Full suite command | `pnpm exec playwright test` |

### Existing Tests (e2e/contact-form.spec.ts — 7 tests)
- "shows validation errors on empty submission" — clicks submit, expects `Name is required`
- "shows invalid email error" — fills bad email, submits, expects `Invalid email address`
- "shows message length error" — short message, expects `/at least 20 characters/`
- "displays product context banner" — searchParams product= pre-fills
- "all form fields are accessible" — field presence check
- "form has proper labels" — label[for] check
- "submit button is present and enabled" — button check

### Impact of D-01 (validation mode change) on existing tests
The `mode: "onBlur"` change does NOT break existing tests — all tests submit the form before checking errors. The `handleSubmit` path always runs full validation regardless of mode setting. **All 7 existing tests should continue to pass.**

### New test coverage needed
| Behavior | Test Type | Command |
|----------|-----------|---------|
| Error clears when user corrects field after blur | E2E smoke | `pnpm exec playwright test e2e/contact-form.spec.ts` |
| Inline error banner shown on server error (submitError state) | E2E | Add to contact-form.spec.ts |
| Form data preserved after submit error | E2E | Add to contact-form.spec.ts |
| Channels visible above form on mobile viewport | E2E | Add to contact-form.spec.ts |

### Wave 0 Gaps
- [ ] Verify `src/components/ui/collapsible.tsx` exists — if not, scaffold with `npx shadcn@latest add collapsible`
- [ ] Verify `@emailcheck/email-validator-js` TypeScript export shape after `pnpm add`

---

## Open Questions

1. **@emailcheck/email-validator-js exact API surface**
   - What we know: v3.4.3 on npm, TypeScript support mentioned, has MX + disposable check
   - What's unclear: exact import (`import { validateEmail } from ...` vs `import Validator from ...`), return type shape `{ valid: boolean }` vs something else
   - Recommendation: At implementation time, read `node_modules/@emailcheck/email-validator-js/dist/index.d.ts` before writing the server action code

2. **shadcn/ui Collapsible availability**
   - What we know: shadcn/ui is installed, Radix UI is available
   - What's unclear: whether `src/components/ui/collapsible.tsx` was scaffolded
   - Recommendation: Check in Wave 0; add scaffold step if missing

3. **"officeDetails" i18n key**
   - What we know: no existing key for the collapsible trigger label
   - Recommendation: Add `"officeDetails": "Office Details"` to all 5 locale files as part of the layout task

---

## Sources

### Primary (HIGH confidence)
- Direct code reading: `contact-form.tsx`, `contact/page.tsx`, `actions/contact.ts`, `schemas/contact.ts`
- npm registry: `@emailcheck/email-validator-js@3.4.3` version + description confirmed
- Phase 14 About page: flex-col gap pattern confirmed at line 77 of `about/page.tsx`
- react-hook-form docs (training knowledge): `mode` + `reValidateMode` config options are stable, well-documented

### Secondary (MEDIUM confidence)
- `@emailcheck/email-validator-js` API surface: inferred from package name + description; not verified from source

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages exist, versions confirmed
- Architecture: HIGH — patterns derived from existing code, react-hook-form config is straightforward
- Email validator API: LOW — exact import/return shape unverified; must check at implementation time
- Layout patterns: HIGH — duplicate-render approach is simple and established in codebase
- Pitfalls: HIGH — all derived from reading existing code

**Research date:** 2026-04-03
**Valid until:** 2026-05-03 (stable domain)
