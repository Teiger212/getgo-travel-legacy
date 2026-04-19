# SOP: Post-Trip

Trip ended. Goal: warm follow-up, review captured, future booking seeded — without being annoying.

## Trigger
Booking status → **Completed** (trip end date passed + supplier confirmed guest disembarked / tour ended).

## T+1 day: Upsell

Marketing/owner sends one warm message via guest's `latest_channel`:

- Acknowledge the trip ended ("hope you loved it")
- Brief, specific: reference the actual product they did
- Soft offer: one related experience (e.g. did Ha Long → suggest Ninh Binh / Hoi An / Sapa)
- No discount language. No urgency tactics.
- Closing: "if you're back in Vietnam — or know someone planning a trip — we'd love to help."

Update `upsell_sent_at`.

If guest had a complaint or service issue during trip → **skip the upsell entirely**, send an apology + how-we'll-fix-it instead. Founder reviews before send.

## T+3 days: Review request

One message. Same channel.

- Thank them again
- One link / one ask: review on whichever platform we're prioritizing this quarter (TBD per `<review-strategy doc>`)
- Optional second link: TripAdvisor / Google as fallback

Update `review_request_sent_at`.

If guest left a review → reply within 48h on the platform itself, by name, no template language.

## T+7 days: Archive

Booking owner sets `archived = true`. Status stays **Completed**. Lead is not deleted — it becomes a returning-guest signal for any future inquiry from the same email/phone.

## Don'ts

- Don't send a third follow-up. Two messages max post-trip.
- Don't ask for the review *before* asking how the trip went. Sequence matters.
- Don't pitch a discount. We don't compete on price (per brand positioning).
- Don't send post-trip messages from a different name than the booking owner — guest just spent days dealing with one person, switching breaks rapport.

## Escalate to founder if

- Guest mentioned a service issue during trip (review the trip log, founder writes the apology)
- Guest left a public review with a complaint
- Guest replies asking about a refund, partial refund, or compensation
- Guest mentions referrals or repeat-trip intent — pass to founder for personal touch + future-bookings list
