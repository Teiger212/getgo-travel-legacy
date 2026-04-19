# SOP: Walk-In

Foot traffic from the Old Quarter shop. Goal: capture every visitor who shows interest, follow up same day, never lose a contact to a forgotten paper note.

## Phase-0 reality

Until `/staff/walk-in` ships in Phase 1, capture is **pen + paper at the desk, transferred to emergency sheet within the same business hour**.

## On arrival

1. Greet, ask in their language (try greeting in their guess language; switch fast if wrong).
2. Find out: are they (a) browsing, (b) actively planning a Vietnam trip, (c) looking for something specific (cruise / tour / multi)?
3. If browsing-only → friendly, give one card, no capture pressure. Move on.
4. If planning or specific → continue below.

## Capture (target <30 seconds of their time)

Required:
- **Contact handle:** WhatsApp **or** Zalo **or** phone (one is fine)
- **Interest:** cruise / tour / multi / other
- **Travel window:** approximate is fine ("next week," "May")
- **Pax:** count

Nice-to-have:
- Name (optional — many won't give it on first visit)
- Language preference
- Anything they specifically asked about

Always auto-set:
- `first_touch_channel` = walk_in
- `first_touch_source` = walk_in
- `owner` = staff member at the desk
- `created_at` = now
- `stage` = New

## After they leave

Within the same business hour:

1. Transfer the paper note into the emergency sheet (Leads tab).
2. Send first-touch follow-up via their preferred channel within `response-sla.md` walk-in-equivalent timing — same business day.
   - Reference the conversation specifically ("great chatting earlier — here's that cruise we mentioned…")
   - Move stage → **Contacted**.

## Phase-1+ behavior (preview)

Once `/staff/walk-in` mobile form ships:
- Capture happens on the staff phone in <30 seconds
- POSTs directly to Twenty CRM API
- Same fields, no paper, no manual transfer

Until then: **paper + sheet + same-day digital follow-up.**

## Don'ts

- Don't push for a deposit at the counter on first visit unless they explicitly want to book on the spot
- Don't promise a specific founder will follow up (`project_team_framing.md`)
- Don't lose the paper note. If you can't transfer to the sheet within the hour, message a teammate to do it.
- Don't pitch the catalogue at someone who's just browsing — leave a card, let it breathe

## Escalate to founder if

- Walk-in wants to book on the spot for >5 pax or unusual itinerary
- Walk-in is press / partnership / supplier
- Same person walks in for the third time without booking — founder may want to engage personally
