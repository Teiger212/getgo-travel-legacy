# Phase 15: Page Polish — Contact - Context

**Gathered:** 2026-04-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Polish the Contact page — form UX, validation, mobile layout, visual refinement, loading/success/error states. The page is already functional; this phase refines the experience.

</domain>

<decisions>
## Implementation Decisions

### Form Interactions
- **D-01:** Validation triggers on blur + on change after first error (react-hook-form `mode: "onBlur"` with `reValidateMode: "onChange"`)
- **D-02:** Validation errors appear inline below field with red ring on input (current pattern, keep as-is)
- **D-03:** Add email verification in `sendContactEmail` server action using `@emailcheck/email-validator-js` — free, no API key, checks MX records + disposable email detection (~2000 providers). Catches typo domains (`@gmial.com`) and throwaway emails (Mailinator, Guerrilla). Skip SMTP mailbox check (unreliable — Gmail/Outlook always return "ok"). Fail open — if DNS lookup fails, allow submission anyway.

### Mobile Layout
- **D-04:** Channels (WhatsApp, Zalo, Call, Email) move ABOVE the form on mobile — travelers prefer chat, should be the first thing they see
- **D-05:** Office details (address, hours) collapsible on mobile, but Google Maps embed stays always visible (no accordion for map)
- **D-06:** On desktop, current sidebar layout stays (form left 2/3, sidebar right 1/3)

### Visual Hierarchy
- **D-07:** Remove Card wrapper from sidebar content — render channels, office details, and map without card chrome. Keep Card wrapper on the form only.
- **D-08:** Apply parent `flex-col gap` spacing pattern (established in Phase 14 About page)

### Success/Error UX
- **D-09:** Success state: inline replacement with checkmark + message (current behavior). No confetti, no redirect. Clean and simple.
- **D-10:** Error state: inline banner above form with retry. Preserve form data so user doesn't retype.

### Claude's Discretion
- Submit button micro-interactions (loading spinner, disabled state styling)
- Focus ring styling and tab order
- Spacing/typography refinements

</decisions>

<canonical_refs>
## Canonical References

No external specs — requirements fully captured in decisions above

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ContactForm` client component at `src/app/[locale]/(site)/contact/contact-form.tsx` — react-hook-form + zod + @hookform/resolvers already wired
- `contactSchema` at `src/lib/schemas/contact.ts` — zod schema with `z.string().email()`
- `sendContactEmail` server action at `src/app/actions/contact.ts` — server-side submission handler
- `FadeIn` component for scroll reveals
- `ListingPageLayout` wrapper (provides breadcrumbs, title, description)
- Channel icons: `SiWhatsapp`, `SiZalo` from `@icons-pack/react-simple-icons`

### Established Patterns
- react-hook-form with zodResolver for form validation
- Suspense boundary with skeleton fallback for form loading
- Booking pre-fill via searchParams (`?product=...&cabin=...&checkin=...`)
- `LocalBusinessJsonLd` for structured data (TravelAgency schema)

### Integration Points
- Form submit → `sendContactEmail` server action
- Sanity siteSettings for contact info (email, phone, address, hours)
- Fallback values hardcoded for when Sanity is unconfigured

</code_context>

<specifics>
## Specific Ideas

- Email validation: use `@emailcheck/email-validator-js` in the server action (MX + disposable detection, no API key). Fail open — if DNS lookup fails, allow submission anyway.
- Mobile channel buttons should be prominent — 44px touch targets, full-width or centered row

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 15-page-polish-contact*
*Context gathered: 2026-04-03*
