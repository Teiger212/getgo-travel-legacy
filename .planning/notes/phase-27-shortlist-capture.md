---
title: Phase 27 Reframe — Shortlist Capture & Nurture
date: 2026-04-13
context: gsd-explore session, branch gsd/phase-27-email-collection
status: decided
---

# Phase 27 Reframe: Shortlist Capture & Nurture

Captured from a `/gsd-explore` session on 2026-04-13. Phase 27 was originally
scoped as "Email Collection" — generic newsletter signup with exit-intent or
inline blog CTA. This note records why that framing was dropped, what replaced
it, and what's deferred to post-launch.

## What's wrong with the original framing

1. **No offer.** "Subscribe to our newsletter" is plumbing, not a value prop.
   Without a real reason to hand over an email, capture rates are 0.5-1% and
   the list rots.
2. **Wrong placement.** Roadmap suggested blog-based capture and exit-intent.
   Blog isn't where research-mode traffic concentrates — cruise/tour detail
   pages are. Exit-intent doesn't work on mobile, which is 60% of traffic.
3. **No team capacity for ongoing newsletter.** Editorial newsletter = ongoing
   writing commitment we can't currently sustain.

## Decision chain

Worked through three offer types: (1) one-time utility asset (PDF / guide),
(2) price/availability watch, (3) editorial newsletter. Picked utility.

Within utility, evaluated three asset shapes:
- Quiz → top 3 cruise recommendations
- Itinerary builder → personalized multi-region plan
- Saved comparison / shortlist → "your saved cruises, in your inbox"

Initial pick was the quiz, because it matched the brand voice ("local friend
asking the right questions") and the closing motion (80% direct booking, 20%
sales conversation — confirmed during the session).

**Then we discovered Phase 25 ("Decision Engine Completion") has no scoring
logic.** It's editorial pick + better CTA copy. So a quiz wouldn't *extend*
existing scoring — it would build the first real decision logic in the
codebase, requiring a Sanity schema audit (do cruises have enough scoreable
attributes?) and ~3-4 weeks of work. Too big for a pre-launch phase.

Pivoted to **save-your-shortlist** as the v1 capture mechanism. Quiz becomes
a separate post-launch idea (see `seeds/trip-match-quiz-v2.md`).

## Phase 27 v1 scope

**Save-your-shortlist + 2-email sequence.**

- "Save for later" button on cruise (and possibly tour) cards/detail pages
- Client-side shortlist state, then email gate when user wants to save/send
- **Email 1 (immediate):** side-by-side comparison of saved items + decision-aid
  copy in the local-friend voice ("5 questions to ask before booking" or
  similar)
- **Email 2 (48hr follow-up):** "Still deciding?" nudge with team reply-to CTA
  for the 20% who want consultation
- **Reply-to:** real team address (not noreply@), so the consultation funnel
  works
- **Transport:** Resend (already chosen)
- **Estimated scope:** ~4-6 days

## Why this fits the brand

A shortlist email isn't generic marketing — it's the local-friend version of
"here's what I'd compare if I were you." The decision-aid copy and team
reply-to keep it conversational. No "subscribe to our newsletter" framing,
no fake urgency, no manipulation.

## Closing motion

Direct booking via existing funnel (80%) with sales-call CTA as the 20%
fallback. Email 2 explicitly bridges to the consultation path — anyone who
hits reply lands in the team inbox.

## Open questions (see research/questions.md)

- Cruises only for v1, or cruises + tours?
- Soft email gate (browse → save → email anytime) or hard gate (email upfront)?
- 48hr follow-up trigger — always, or only if no booking/engagement?
- GDPR / double opt-in for international list?

## Roadmap impact

- Phase 27 entry rewritten from "Email Collection" → "Shortlist Capture & Nurture"
- Phase 25 status corrected from "In Progress" → "Complete" (PR #93 + PR #94 merged)
- Trip-match quiz (original Phase 27 reframe candidate) moved to seed for
  post-launch
