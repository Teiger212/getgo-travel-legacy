# GetGo Travel

## What This Is

A Vietnam travel agency website helping international travelers confidently choose and book cruises, tours, and travel packages across Vietnam. The site serves as the digital storefront for a Hanoi-based agency, positioning itself as a knowledgeable local friend — not a faceless booking engine or a Ha Long Bay-only operator.

## Core Value

Travelers can discover, compare, and confidently choose the right Vietnam travel experience without fear of scams or quality mismatch.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. -->

- ✓ Home page with hero, featured cruises/tours, stats, testimonials, USPs — existing
- ✓ Cruise listing with filters (price, rating, duration) + detail pages with image gallery — existing
- ✓ Tour listing with pagination and region filtering + detail pages — existing
- ✓ Blog listing + detail pages (per-locale schema, functional) — existing
- ✓ About page with team members and testimonials — existing
- ✓ Contact page with form layout — existing
- ✓ 5-locale i18n (en, vi, zh, ko, ja) with next-intl — existing
- ✓ Sanity CMS with parent+child translation pattern (cruise, tour, teamMember, testimonial) — existing
- ✓ SEO: JSON-LD structured data, hreflang, Open Graph — existing
- ✓ Header with transparent→solid scroll transition, mobile nav, language switcher — existing
- ✓ Animation system: FadeIn, StaggerChildren, Counter (Framer Motion) — existing
- ✓ ISR with webhook revalidation + draft preview mode — existing
- ✓ Security headers (CSP, HSTS, X-Frame-Options) — existing

### Active

<!-- Current scope. Building toward these. -->

- [ ] Reposition site from "Ha Long Bay cruise agency" to "Vietnam travel agency" across all touchpoints (CLAUDE.md, DESIGN.md, structured data, translations, site copy)
- [ ] Interactive explore/map page with region drill-down (in progress on feature branch)
- [ ] Packages product type (similar to tours — Sanity schema, listing, detail pages)
- [ ] Booking/conversion flow (model TBD: inquiry form, external booking, or on-site — needs decision)
- [ ] Contact form actually submits (wired to email, CRM, or backend)
- [ ] Migrate blogPost schema to parent+child pattern (last legacy content type)
- [ ] Remaining Sanity content population (cruises, tours, packages, blog posts)
- [ ] UI/design polish pass for launch quality
- [ ] Testing foundation (Vitest + Testing Library for critical paths)
- [ ] CI/CD pipeline (GitHub Actions: lint, type-check, test, build)

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- Dark mode — photography-heavy content loses aspirational quality on dark backgrounds
- Real-time chat — high complexity, not core to conversion at launch
- User accounts / login — no user-facing authentication needed for v1
- On-site payment processing — too complex for v1; conversion model still TBD
- Mobile app — web-first, responsive design covers mobile use case
- Video hosting — storage/bandwidth costs, embed YouTube/Vimeo instead
- Multi-currency pricing — show USD, handle currency in booking conversation

## Context

- **Users**: International travelers (Western, Asian) researching Vietnam travel. 60% mobile. Decision cycle 14–60 days across multiple sessions. Scam anxiety is the #1 barrier.
- **Brand**: Friendly, authentic, expert. Conversational but professional. Low-pressure CTAs. "Travelers/guests" not "tourists/customers." "Ha Long" (two words) always.
- **Aesthetic**: Editorial + organic. Magazine-quality photography, generous whitespace, storytelling-first. Anti-references: cheap Vietnamese tour sites, generic Booking.com, over-designed parallax sites.
- **Tech**: Next.js 16 (App Router, React 19), Tailwind CSS 4 (OKLch), shadcn/ui, Sanity v3, next-intl. ~10K lines across 69+ files.
- **Content**: Sanity CMS partially populated. 4/5 content types on parent+child pattern. blogPost migration deferred.
- **Operations**: Hanoi-based team. Zoho CRM env vars configured but no integration yet. Google Analytics active.
- **Current branch**: `feature/explore-interactive-map` — active work on explore page with Vietnam SVG map and region drill-down.

## Constraints

- **Tech stack**: Next.js 16 + Sanity v3 + next-intl — established, no framework changes
- **i18n**: 5 locales must work for all new features (en, vi, zh, ko, ja)
- **Light mode only**: No dark mode at launch
- **Content terminology**: "Ha Long" (never "Halong"), "travelers/guests" (never "tourists/customers")
- **Mobile-first**: 60% mobile traffic, 44px touch targets, sticky CTAs
- **WCAG 2.1 AA**: Accessible by default — contrast, keyboard nav, reduced-motion fallbacks
- **API costs**: Use Anthropic API credits sparingly, prefer local approaches

## Key Decisions

<!-- Decisions that constrain future work. Add throughout project lifecycle. -->

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Parent+child translation pattern for Sanity | Cleaner than per-locale docs, supports language fallback via coalesce() | ✓ Good |
| Biome over ESLint | Faster, simpler config, handles formatting + linting | ✓ Good |
| No test framework yet | Early stage, focus on features first | ⚠️ Revisit — site is now complex enough to need tests |
| Booking/conversion model | Need to decide: inquiry form vs external booking vs on-site | — Pending |
| Packages as product type | Similar to tours, may share schema/components or be separate | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd:transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-03-22 after initialization*
