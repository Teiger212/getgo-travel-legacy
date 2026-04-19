# SOP: Pre-Trip

Booking is **Supplier Confirmed**. Goal: guest arrives prepared, supplier is reconfirmed, no day-of surprises.

## Trigger
`trip_start_date` is approaching. Three checkpoints: T-7, T-3, T-1.

## T-7 days: Pre-Trip Pack

Booking owner sends the pre-trip pack via the guest's `latest_channel`. Pack includes:

- Trip recap (dates, supplier, cabin/tour name, pax)
- Pickup details: location, time window, our contact phone
- What to bring (per product type — cruise vs tour checklist)
- Dress / weather note for the season
- Currency + tipping note (concise; not preachy)
- Emergency contact (one phone, ours)
- Confirmation that balance is due on arrival, with amount

Update booking: `pre_trip_sent_at`, status → **Pre-Trip Sent**.

If guest hasn't supplied passport / dietary / mobility yet — chase it with the pack as the natural prompt.

## T-3 days: Reachability check

On-shift agent (not necessarily booking owner) confirms:

- Guest's reachable contact for trip-day (phone + Zalo/WhatsApp)
- No itinerary changes needed
- Any last-minute dietary / mobility updates landed

If guest is unreachable for >24h at this stage → escalate to founder.

## T-1 day: Day-before reconfirmation

**Booking owner.** Hard deadline: **17:00 ICT**.

1. Reconfirm with supplier (call or message). Get verbal/written ack.
2. Reconfirm with guest (message). Confirm pickup time + meeting point.
3. Update `day_before_reconfirmed_at`.

If supplier hasn't reconfirmed by 17:00 ICT → P1, founder takes over (`response-sla.md` escalation row).

## Trip day

On-shift agent owns reachability. If guest doesn't show at pickup time + 15 min:

1. Call guest phone
2. Message all available channels (Zalo / WhatsApp / SMS)
3. Notify supplier of delay
4. If unreachable >30 min past pickup: notify founder

Move booking status → **Trip Active** when supplier confirms guest is on board / on tour.

## Don'ts

- Don't send the pre-trip pack via a different channel than the guest has been using — break their context, miss the message
- Don't skip T-3 even if everything looks clean. The check itself is the value
- Don't promise things the supplier hasn't agreed to
- Don't send the pre-trip pack in English-only if guest's language was vi/zh/ko/ja — use the matching template

## Escalate to founder if

- Supplier no-response by T-1 17:00 ICT
- Guest unreachable >24h at T-3
- Guest no-show >30 min past pickup
- Itinerary change requested in the T-7 to T-1 window
