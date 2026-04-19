# SOP: New Inquiry

Inbound contact lands. Goal: first human reply within `response-sla.md`, lead in the sheet within the same business hour.

## Trigger
Any of: website form submission, Zalo/WhatsApp/FB message, email, walk-in, phone call.

## Steps

1. **Acknowledge** within SLA (`response-sla.md`).
   - Real first name on the reply.
   - Match the language they wrote in (en/vi/zh/ko/ja) — fall back to English if unsure.
   - Don't pitch yet. Acknowledge → ask one clarifying question.

2. **Capture in emergency sheet** (Leads tab) within the same business hour.
   - Required: `created_at`, `first_touch_channel`, `latest_channel`, `owner` (you), `stage` = New
   - Whatever you have: name, contact handle, language, rough trip interest
   - `first_touch_source`: utm_* if from website form; else "referral" / "direct" / "walk_in"

3. **Move to Contacted** the moment you send the reply. Update sheet.

4. **Qualify** in 1–3 message exchanges. You need:
   - Pax count
   - Travel window (exact dates or month)
   - At least one product interest (cruise / tour / multi)
   - Budget signal (tight / mid / premium / unspecified)

5. **Move to Qualified** once you have all four. Update sheet.

6. **Set `next_action_date`** on every stage transition. No lead leaves your hands without a next step.

## Don'ts

- Don't reply on two channels for the same conversation (`channel-policy.md` rule 1).
- Don't promise founder names will reply (`project_team_framing.md`). Use "our team" / "our travel specialists."
- Don't quote yet — quoting belongs in `sop-booking-confirmation.md`.
- Don't lean on scam-anxiety framing (per project content rules). Lead with concrete proof: real photos, real dates, real prices.

## Hand-off

If you go off shift before the lead reaches Qualified, write `transferring to <name>` in the thread + sheet, and ping the next agent directly. No silent hand-offs.

## Edge cases

- **Group inquiry (>5 pax):** Flag to founder — direct-bookings v1 caps at 5 pax (`project_direct_bookings.md`).
- **<48h lead time:** Flag to founder — v1 minimum is 48h.
- **Wrong product (e.g. backpacker budget for premium catalogue):** Be honest. Refer out if appropriate. Mark Lost / `bad-fit`.
- **Bot / spam:** Mark Lost / `other` with note "spam." Don't reply.

## Escalate to founder if

- Pax > 5 or trip lead time < 48h
- Custom itinerary request (v2 territory)
- Any payment / refund / dispute language in the inbound
- Anything that smells like press, partnership, or B2B
