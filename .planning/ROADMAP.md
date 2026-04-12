# Roadmap: GetGo Travel v1

**Created:** 2026-03-22
**Last updated:** 2026-04-13
**Core Value:** Travelers can discover, compare, and confidently choose the right Vietnam travel experience without fear of scams or quality mismatch.

---

## Phase Overview

### Completed (25 phases)

Phases 0, 1, 2, 2.1, 2.2, 2.3, 3, 4, 5+6, 7, 8, 9, 9.5, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24 — all complete. See STATE.md for details.

### Outstanding

| # | Phase | Notes | Status |
|---|-------|-------|--------|
| 23 | Cruise + Cabin Type Booking | Booking flow, cabin selection, payments | Not Started |
| 25 | 1/2 | In Progress|  |
| 26 | Analytics & Tracking | GA events, Search Console, conversion tracking | Not Started |
| 27 | Email Collection | Newsletter sign-up, lead capture, nurture | Not Started |
| 28 | Social Proof Patterns | "X travelers chose this", ratings near CTAs | Not Started |
| 29 | Content Quality Audit & Cleanup | Markdown artifacts, LLM artifacts, bad copy | Not Started |

**Next up:** Phase 25 — Decision Engine Completion

---

## Phase 23: Cruise + Cabin Type Booking

**Rationale:** The BookingStub is currently a stub that redirects to the contact form. This phase replaces it with a real booking flow — cabin type selection, date/guest confirmation, and payment integration. Converts the site from an inquiry-only funnel to direct bookings.

**Scope:** End-to-end booking flow for cruises with cabin type selection. Research payment providers, build booking confirmation UI, integrate with backend/CMS.
**Requirements covered:** _(booking conversion — extends PROD-01 booking stub)_
**Status:** Not Started

**Research areas (TBD during discuss + research):**
- **Payment provider**: Stripe, PayOS (Vietnam), or inquiry-only with manual confirmation?
- **Booking model**: instant confirmation vs. request-to-book with operator approval?
- **Cabin availability**: real-time from operator API, manual in Sanity, or hybrid?
- **Pricing**: per-cabin fixed price, dynamic by date, or seasonal tiers?
- **Confirmation flow**: email confirmation, booking reference, guest dashboard?
- **Cancellation policy**: refund rules, modification window
- **Mobile UX**: bottom-sheet booking on mobile, sticky summary bar

**Plans:** TBD — scope during `/gsd:discuss-phase --research`

---

## Phase 25: Decision Engine Completion

**Rationale:** The decision engine components are partially live (`feat/decision-engine` branch). The remaining gaps — featured hero card above grids, CTA copy upgrade — are the highest-leverage conversion improvements before launch. Source: PMF-GTM §2.5.1.

**Status:** Planning

**Plans:** 1/2 plans executed

Plans:
- [x] 25-01-PLAN.md — FeaturedHeroCard component + wire into /cruises and /tours
- [ ] 25-02-PLAN.md — CTA copy upgrade site-wide + delete feat/decision-engine branch

---

## Phase 26: Analytics & Tracking

**Rationale:** Launch without analytics is flying blind. GA goals, conversion events, and Search Console must be wired before launch so Day 1 data is clean. Source: PMF-GTM §2.4 Phase A.

**Goal:** Close the three remaining analytics gaps before launch — (1) add tracking for explore map section/region clicks, blog CTA clicks, and filter usage on /cruises and /tours; (2) ship a public `robots.txt` that blocks internal routes and points to the sitemap; (3) document Google Search Console submission steps so the user can verify manually. Vercel Analytics is already enabled (2026-04-13).

**Status:** Planning

**Plans:** 1 plan

Plans:
- [ ] 26-01-PLAN.md — Extend events library with `filter_applied`; wire tracking into vietnam-map + map-detail-view (explore_map, explore_region), blog-editorial-cta (blog_cta), cruise-filters + tour-filters (filter_applied); create public/robots.txt; document GSC submission steps in SUMMARY

---

## Phase 27: Email Collection

**Rationale:** Travelers research over 14-60 days. Capturing email before they're ready to book lets us nurture them back. Currently no collection mechanism exists. Source: PMF-GTM §2.2 Tier 3 / Part 3 gap 12.

**Status:** Not Started

**Plans:**
- 27-01: Newsletter/lead capture UI (blog subscription, exit-intent or inline CTA); integrate with email provider (TBD — Resend list or Zoho); confirmation email flow

---

## Phase 28: Social Proof Patterns

**Rationale:** Surfacing phrases like "Highest rated by 200+ travelers" or "Booked 15 times this month" near CTAs borrows other travelers' judgment and directly reduces decision friction and scam anxiety. Source: PMF-GTM §2.5.1 item 5-6.

**Status:** Not Started

**Plans:**
- 28-01: Social proof component near product CTAs (review count + rating, booking frequency signals); wire into cruise/tour detail pages and product cards where data exists

---

## Phase 29: Content Quality Audit & Cleanup

**Rationale:** LLM-generated product content is inconsistent and contains artifacts that damage credibility: markdown syntax in plain-text fields, irrelevant text in includes/excludes, hallucinated details, off-brand copy, duplicate/redundant information. A systematic audit pass across all cruises and tours is needed before launch. Source: founder observation post-import.

**Status:** Not Started

**Plans:**
- 29-01: Audit pipeline — script to flag suspect content patterns (markdown in plain-text fields, overlong includes/excludes items, suspicious characters, placeholder text); output report per product
- 29-02: Bulk cleanup pass — fix flagged items in Sanity Studio or via migration script; normalize includes/excludes to clean bullet-point lists; remove off-topic content
- 29-03: Spot-check review — manual review of high-visibility products (isFeatured, top-rated) to catch anything the script missed; verify brand voice consistency

---

## Impeccable Skills

| Skill | When to invoke | Phases |
|-------|----------------|--------|
| `/impeccable:critique` | Before starting design changes — evaluate current state for highest-impact fixes. | 25, 28 |
| `/impeccable:frontend-design` | When building new UI components that need high design quality. | 23, 25, 28 |
| `/impeccable:polish` | After feature implementation — alignment, spacing, consistency. | 25, 28 |
| `/impeccable:adapt` | After desktop UI — verify responsive behavior across breakpoints. | 23, 25, 28 |
| `/impeccable:clarify` | When UX copy or microcopy needs improvement. | 25 (CTA copy), 28 (social proof framing) |
| `/impeccable:audit` | Comprehensive quality audit before milestone completion. | Before launch |

---

*Roadmap created: 2026-03-22 | Trimmed: 2026-04-12 — archived completed phases 0–24 to STATE.md | Phase 26 plan finalized: 2026-04-13*
