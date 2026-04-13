---
title: Trip-Match Quiz (Decision Engine v2)
trigger_condition: post-launch, after Sanity schema audit confirms cruises/tours have enough scoreable attributes (price tier, vibe tags, group size fit, departure point, "best for"). Re-evaluate when ready to invest 3-4 weeks in real decision logic.
planted_date: 2026-04-13
---

# Trip-Match Quiz (Decision Engine v2)

A 5-7 question on-site quiz that scores user input against the cruise/tour
catalogue and returns a ranked top 3 with explanations. Email-gated for
delivery + nurture, but the primary value is the recommendation itself.

## Why this is interesting

- Matches the "knowledgeable local friend asking the right questions" brand
  voice — better than passive recommendations
- Closes directly to booking (80/20 direct-book closing motion confirmed for
  the agency)
- High perceived value → high email capture rate compared to generic newsletter
- Reuses the catalogue investment instead of building parallel content

## Why it's deferred

1. **No scoring logic exists.** Phase 25 ("Decision Engine") is editorial
   pick + CTA copy — no actual scoring algorithm. Quiz would build it from
   scratch.
2. **Schema audit needed.** Cruises/tours may not have enough structured
   attributes to score against. Some exist (`bestFor`, price), others
   probably don't (vibe tags, group size fit, traveler type).
3. **Real product feature.** Result page UX, scoring algorithm design,
   weighted match logic, "must-have vs nice-to-have" inputs — all real
   design work.
4. **Scope estimate:** ~3-4 weeks focused work.

Too big for pre-launch. Phase 27 v1 (shortlist capture) ships the email
infrastructure first.

## Trigger to revisit

- Launch is past and v1 capture data shows demand for stronger guidance
- Team has bandwidth for a 3-4 week product feature
- A schema audit confirms cruises/tours can be scored on enough dimensions
  to make recommendations feel personalized rather than generic

## Decisions to make when revisiting

- **Cruises only or cruises + tours?** Cruises is the sharper category.
- **Hard email gate (email before results) or soft (results then email to
  save/share)?** Soft has lower capture, better UX.
- **Where does it live?** Dedicated `/find-your-cruise` route, modal from
  homepage CTA, or embedded on listing pages?
- **Scoring model?** Hard filters + soft sort, weighted match, or
  must-have/nice-to-have?
- **Result email content?** Just the 3 cards, or a written explanation per
  match in the local-friend voice?

## Reuses from Phase 27 v1

- Resend transport
- Reply-to-team pattern for consultation fallback
- Decision-aid copy approach (local-friend voice)
- Probably the email template skeleton if Email 1 is reusable
