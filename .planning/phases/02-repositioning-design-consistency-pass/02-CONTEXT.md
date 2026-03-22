# Phase 2: Repositioning + Design Consistency Pass - Context

**Gathered:** 2026-03-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Broaden the site's identity from "Ha Long Bay cruise agency" to "Vietnam travel agency" across all identity touchpoints (JSON-LD, OG tags, manifest, key visible copy), then polish visual consistency, component quality, and mobile responsiveness across all pages. Add a logo placeholder to the header. Ha Long Bay content (cruise pages, product descriptions) remains unchanged — it's a product category, not the mission statement.

</domain>

<decisions>
## Implementation Decisions

### Repositioning Scope (REPO-01, REPO-02)
- **D-01:** Update site-level identity strings only — JSON-LD descriptions in `structured-data.ts`, OG descriptions in page `generateMetadata()`, `manifest.ts`, homepage hero tagline, about page intro copy. Product-level copy (cruise descriptions, tour descriptions) stays unchanged.
- **D-02:** JSON-LD `TravelAgency` description changes from "Trusted Ha Long Bay cruise booking agency..." to Vietnam travel agency framing. Keep Ha Long Bay as a mentioned specialty, not the identity.
- **D-03:** `manifest.ts` name changes from "GetGo Travel - Ha Long Bay Cruises" to broader Vietnam travel framing.
- **D-04:** Update `CLAUDE.md` and `DESIGN.md` to reflect Vietnam travel agency positioning (REPO-02). The memory file `project_vietnam_positioning.md` already captures this decision.
- **D-05:** All 5 locale message files must have updated site-level identity strings. Translate the new framing for vi, zh, ko, ja.

### Visual Consistency (DSGN-01, DSGN-02, DSGN-06)
- **D-06:** Systematic audit of all pages, homepage and listing pages (cruises, tours) prioritized as highest-traffic. Fix spacing inconsistencies, heading hierarchy issues, and layout regressions.
- **D-07:** Standardize section padding and card spacing using existing Tailwind spacing scale — no custom design tokens. Ensure consistent use of `max-w-7xl`, `px-4 sm:px-6 lg:px-8` container pattern.
- **D-08:** Refine button, badge, and form component styles. Ensure editorial + organic aesthetic from DESIGN.md is consistent — remove any unintentional gradients or decorative elements.

### Mobile Responsiveness (DSGN-03)
- **D-09:** Audit all pages at 375px (iPhone SE), 390px (iPhone 14), and 428px (iPhone 14 Plus) viewports as specified in roadmap.
- **D-10:** All interactive targets must meet 44px minimum (buttons, links, filter chips). Fix sticky CTA behavior on detail pages.
- **D-11:** Ensure safe-area insets work for modern iPhone notches.

### Logo (DSGN-04)
- **D-12:** Logo is TBD — use a PNG placeholder image (not text). This establishes correct layout (image sizing, aspect ratio, spacing) so the real logo is a one-file swap later. Place placeholder at `/public/images/logo-placeholder.png` (and a white variant for transparent header).
- **D-13:** Logo must work in both transparent (white version over hero) and solid (dark/colored version) header states. Use `next/image` for the logo element. Wire to home route via `Link` from `@/i18n/navigation` (already done).
- **D-14:** Add appropriate `alt` text and `aria-label` for the nav landmark.

### Claude's Discretion
- Specific spacing values and section padding standardization
- Which heading hierarchy issues to fix and how
- Component refinement details (border radius, shadows, hover states)
- Mobile breakpoint fix specifics beyond the audited viewports
- How to refine the text logo styling (font weight, letter spacing, size)
- Whether to add a simple SVG icon alongside the text logo placeholder

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase Scope
- `.planning/ROADMAP.md` — Phase 2 plans 2.1-2.4 with full descriptions and success criteria
- `.planning/REQUIREMENTS.md` — REPO-01, REPO-02, DSGN-01, DSGN-02, DSGN-03, DSGN-04, DSGN-06 requirement definitions

### Design Direction
- `docs/DESIGN.md` — Brand personality, aesthetic direction, anti-references, color palette, typography, design principles

### Identity Touchpoints (to update)
- `src/lib/structured-data.ts` — JSON-LD TravelAgency + WebSite schemas with current Ha Long Bay descriptions
- `src/app/manifest.ts` — PWA manifest with "Ha Long Bay Cruises" name
- `src/app/[locale]/(site)/page.tsx` — Homepage with JSON-LD rendering and metadata
- `src/app/[locale]/(site)/about/page.tsx` — About page with organization JSON-LD

### Header/Logo
- `src/components/layout/header.tsx` — Current text-only "GetGo Travel" logo at line 69, transparent/solid states
- `src/components/layout/mobile-nav.tsx` — Mobile nav with "GetGo Travel" text at line 40

### Prior Phase Context
- `.planning/phases/00-code-quality-sweep/00-CONTEXT.md` — Phase 0 decisions (Product abstraction, ISR strategy, convention patterns)
- `.planning/phases/01-ci-cd-infrastructure-foundation/01-CONTEXT.md` — Phase 1 decisions (CI pipeline, testing patterns)

### Codebase Maps
- `.planning/codebase/CONVENTIONS.md` — Code style, component patterns, Tailwind usage
- `.planning/codebase/STRUCTURE.md` — File organization and component directory structure

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/structured-data.ts` — Central place for all JSON-LD generation; `ORGANIZATION` constant with address/contact info
- `src/components/layout/header.tsx` — Already has transparent/solid header states with scroll detection
- `src/components/ui/` — shadcn/ui primitives (button, card, dialog, tabs, accordion) for consistency baseline
- `cn()` utility — class merging with tailwind-merge already established
- `src/lib/constants.ts` — `BASE_URL` constant

### Established Patterns
- Container: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8` used across pages
- Color system: OKLch-based Tailwind 4 colors (`emerald-bay`, `golden-hour`, `midnight-karst`, etc.)
- Font: Plus Jakarta Sans loaded via `next/font/google`
- i18n: `getTranslations("namespace")` server-side, `useTranslations("namespace")` client-side
- Metadata: async `generateMetadata()` with `setRequestLocale(locale)` in every page

### Integration Points
- `messages/{locale}.json` — Translation files need updated site-level identity strings
- Homepage hero section — Primary visible copy to update
- `src/app/[locale]/(site)/*/page.tsx` — All page metadata functions reference site name/description
- `CLAUDE.md` and `docs/DESIGN.md` — Project docs to update per REPO-02

</code_context>

<specifics>
## Specific Ideas

- User confirmed logo is TBD — PNG placeholder image preferred over text (establishes correct image layout for future swap)
- Vietnam repositioning was discussed in prior sessions (see memory: `project_vietnam_positioning.md`) — Ha Long Bay stays as product category, not mission statement
- User only cares about accessibility that impacts SEO/rankings (see memory: `feedback_accessibility.md`), not WCAG for its own sake — DSGN-03 mobile audit should focus on usability, not comprehensive ARIA compliance

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 02-repositioning-design-consistency-pass*
*Context gathered: 2026-03-23*
