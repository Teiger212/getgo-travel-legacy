# SOP: Booking Confirmation

Lead reached **Qualified**. Goal: send a quote, get acceptance + deposit, open the booking.

## Trigger
Lead is in stage **Qualified** with all four data points (pax, dates, interest, budget signal).

## Steps

1. **Send quote** within 24h of qualification. Quote includes:
   - Product name + supplier
   - Dates (exact)
   - Pax (adults / children-under-6 split)
   - Per-person price + total
   - Deposit amount: 25% of total (per `project_direct_bookings.md` — pending business sign-off)
   - Balance due: on arrival
   - Cancellation tiers (link or paste from `booking-checklist.md`)
   - Quote validity window (default 7 days)

   Move lead to **Quoted**. Update `next_action_date` (= today + 3 days for nudge).

2. **Day-3 nudge** if no response. One soft nudge in the same channel. Don't multi-channel-spam.

3. **On acceptance:**
   - Move lead to **Won**
   - Open booking record in emergency sheet (Bookings tab)
   - Booking starts at status **Reserved**
   - Copy: `lead_id`, `product_type`, `product_id`, `supplier_id`, `trip_start_date`, `trip_end_date`, `pax_adults`, `pax_children_under_6`, `total_price`, `deposit_amount`

4. **Collect deposit.** Method per current ops (cash / QR / bank transfer — payments TBD per `project_payment_processing.md`).
   - Record `deposit_paid_at` timestamp
   - Move booking status → **Deposit Paid**

5. **Confirm with supplier** within 2 business hours of **Deposit Paid** (per `booking-checklist.md` task 1).
   - Send booking request using the standard template
   - On supplier ack: record `supplier_confirmation_number`, move status → **Supplier Confirmed**

6. **Send confirmation to guest** same business day as **Supplier Confirmed**:
   - Booking reference (the supplier confirmation #)
   - Itinerary recap
   - What we collect next (passport, dietary, mobility, pickup)
   - Pre-trip pack timing (T-7)

7. **Trigger guest-details collection** (per `booking-checklist.md` tasks 5-6). 48h window.

## Cancellation handling

If guest cancels at any point:
- Apply tier from `booking-checklist.md` cancellation tiers based on `trip_start_date - canceled_at`
- Record `cancellation_tier_applied`
- Process refund per current payment ops
- Move booking status → **Canceled**
- Move lead status → **Lost** with `lost_reason` from taxonomy (most often `other` with note)

## Don'ts

- Don't send a quote without supplier price confirmation if margins are tight on this product
- Don't skip the deposit step — **Reserved** without deposit is unstable inventory
- Don't promise specific founder names will handle their booking
- Don't hide cancellation terms — they're part of the quote, not the fine print

## Escalate to founder if

- Quote total > `<threshold TBD>`
- Supplier non-response > 4 business hours
- Guest disputes the deposit or cancellation terms
- Any request for invoice / company billing / VAT

## Hand-off

Booking ownership stays with the agent who closed the deal through **Pre-Trip Sent**. After that, on-shift agent handles trip-day reachability.
