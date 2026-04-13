# Roadmap: GetGo Travel v1

**Created:** 2026-03-22
**Last updated:** 2026-04-13 (Phase 27 reframed via /gsd-explore)
**Core Value:** Travelers can discover, compare, and confidently choose the right Vietnam travel experience without fear of scams or quality mismatch.

---

## Phase Overview

### Completed (25 phases)

Phases 0, 1, 2, 2.1, 2.2, 2.3, 3, 4, 5+6, 7, 8, 9, 9.5, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24 — all complete. See STATE.md for details.

### Outstanding

| # | Phase | Notes | Status |
|---|-------|-------|--------|
| 23 | Cruise + Cabin Type Booking | Booking flow, cabin selection, payments | Not Started |
| 25 | Decision Engine Completion | 2/2 plans merged (PR #93, #94) | Complete (2026-04-12) |
| 26 | Analytics & Tracking | 1/1 | Complete (2026-04-12) |
| 27 | Shortlist Capture & Nurture | 4 plans planned (2026-04-13) | Planning |
| 29 | Content Quality Audit & Cleanup | Markdown artifacts, LLM artifacts, bad copy | Not Started |

**Next up:** Phase 27 — Shortlist Capture & Nurture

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

**Rationale:** The decision engine components were partially live (`feat/decision-engine` branch). The remaining gaps — featured hero card above grids, CTA copy upgrade — were the highest-leverage conversion improvements before launch. Source: PMF-GTM §2.5.1.

**Note:** "Decision Engine" overstates what was built — this phase shipped the editorial-pick FeaturedHeroCard (driven by `isFeatured == true` in Sanity, no scoring) plus a CTA copy upgrade across all 5 locales. No scoring algorithm was introduced.

**Status:** Complete (2026-04-12)

**Plans:** 2/2 plans complete

Plans:
- [x] 25-01-PLAN.md — FeaturedHeroCard component + wire into /cruises and /tours (PR #93)
- [x] 25-02-PLAN.md — CTA copy upgrade site-wide + delete feat/decision-engine branch (PR #94)

---

## Phase 26: Analytics & Tracking

**Rationale:** Launch without analytics is flying blind. GA goals, conversion events, and Search Console must be wired before launch so Day 1 data is clean. Source: PMF-GTM §2.4 Phase A.

**Goal:** Close the three remaining analytics gaps before launch — (1) add tracking for explore map section/region clicks, blog CTA clicks, and filter usage on /cruises and /tours; (2) ship a public `robots.txt` that blocks internal routes and points to the sitemap; (3) document Google Search Console submission steps so the user can verify manually. Vercel Analytics is already enabled (2026-04-13).

**Status:** Planning

**Plans:** 1/1 plans complete

Plans:
- [x] 26-01-PLAN.md — Extend events library with `filter_applied`; wire tracking into vietnam-map + map-detail-view (explore_map, explore_region), blog-editorial-cta (blog_cta), cruise-filters + tour-filters (filter_applied); create public/robots.txt; document GSC submission steps in SUMMARY

---

## Phase 27: Shortlist Capture & Nurture

**Rationale:** Travelers research over 14-60 days. Capturing email before they're ready to book lets us nurture them back. Currently no collection mechanism exists. Source: PMF-GTM §2.2 Tier 3 / Part 3 gap 12.

**Reframe (2026-04-13):** Original "newsletter / exit-intent" framing dropped — generic newsletter signup has no offer, blog isn't where research traffic concentrates, and exit-intent doesn't work on mobile (60% of traffic). Considered a trip-match quiz as the lead magnet but discovered Phase 25 has no scoring logic, so a quiz would require schema work + ~3-4 weeks. Quiz deferred to post-launch (see `seeds/trip-match-quiz-v2.md`). v1 ships **save-your-shortlist** instead — uses existing catalogue data, captures real buying intent. Full reasoning in `notes/phase-27-shortlist-capture.md`.

**Scope:** "Save for later" button on cruise (and possibly tour) cards/detail pages. Client-side shortlist state, then email gate when user wants to save/send. Two-email sequence via Resend: (1) immediate side-by-side comparison + decision-aid copy in the local-friend voice; (2) 48hr "still deciding?" follow-up with team reply-to CTA for the consultation funnel. Reply-to a real address (not noreply@).

**Status:** Planning (4 plans ready)

**Plans:** 4 plans across 3 waves
- [ ] 27-01-PLAN.md — Foundation: Resend + React Email deps, sanityWriteClient, nurtureJob schema, shortlist storage (localStorage + 60-day cookie), zod schemas, i18n keys in all 5 locales (Wave 1, autonomous)
- [ ] 27-02-PLAN.md — UI: useShortlist hook, SaveButton on ProductCard + detail pages, ShortlistBadge + ShortlistDrawer, ShortlistEmailForm with unchecked consent + honeypot (Wave 2, human-verify checkpoint)
- [ ] 27-03-PLAN.md — Email transport: migrate contact.ts to Resend SDK, React Email components (comparison + nurture) in all 5 locales, sendShortlistEmailAction with retry/schedule/idempotency (Wave 2, autonomous)
- [ ] 27-04-PLAN.md — Lifecycle + analytics: cancelNurture on click/contact/unsubscribe, GET+POST unsubscribe route (RFC 8058), 4 new GA4 events + lead_source attribution, DMARC verification checkpoint (Wave 3, human-verify checkpoint)

**Open questions resolved** (originally in `research/questions.md`):
- Cruises AND tours (D-01)
- Soft email gate, triggered by explicit user action (D-05)
- 48hr follow-up sends conditionally; cancelled on click / contact-form / unsubscribe (D-08)
- Single unchecked consent checkbox satisfies GDPR + PDPA + PDPD (D-11)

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
| `/impeccable:critique` | Before starting design changes — evaluate current state for highest-impact fixes. | 25 |
| `/impeccable:frontend-design` | When building new UI components that need high design quality. | 23, 25 |
| `/impeccable:polish` | After feature implementation — alignment, spacing, consistency. | 25 |
| `/impeccable:adapt` | After desktop UI — verify responsive behavior across breakpoints. | 23, 25 |
| `/impeccable:clarify` | When UX copy or microcopy needs improvement. | 25 (CTA copy) |
| `/impeccable:audit` | Comprehensive quality audit before milestone completion. | Before launch |

---

*Roadmap created: 2026-03-22 | Trimmed: 2026-04-12 — archived completed phases 0–24 to STATE.md | Phase 26 plan finalized: 2026-04-13 | Phase 25 marked complete + Phase 27 reframed to Shortlist Capture & Nurture: 2026-04-13*
