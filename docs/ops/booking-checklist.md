# Booking Checklist

Every confirmed booking opens this checklist. Items are sequential unless marked parallel. Owner and SLA are non-negotiable; reassign when on leave but never leave blank.

```
Reserved → Deposit Paid → Supplier Confirmed → Pre-Trip Sent → Trip Active → Completed → Canceled
```

## Status definitions

| Status | Means |
|---|---|
| **Reserved** | Quote accepted, booking record opened, deposit not yet received |
| **Deposit Paid** | 25% deposit received and reconciled (per `project_direct_bookings.md`); placeholder values until business sign-off |
| **Supplier Confirmed** | Operator confirmation number recorded |
| **Pre-Trip Sent** | Pre-trip pack delivered to guest; reachability confirmed |
| **Trip Active** | Guest is currently on the experience |
| **Completed** | Trip ended, post-trip flow initiated |
| **Canceled** | Booking voided; refund (if any) processed per cancellation tier |

## Tasks

| # | Task | Owner | SLA | Notes |
|---|------|-------|-----|-------|
| 1 | Confirm supplier availability | Booking owner | Within 2 business hours of **Reserved** | Per `project_direct_bookings.md` typical wait |
| 2 | Send supplier booking request | Booking owner | Same business day as availability confirm | Use template; cc internal |
| 3 | Record supplier confirmation number | Booking owner | Same business day as receipt | Field: `supplier_confirmation_number` |
| 4 | Collect deposit | Booking owner | Per quote terms (TBD per `project_booking_tbd.md`) | Default 25% per direct-bookings doc |
| 5 | Collect guest details | Booking owner | Within 48h of **Supplier Confirmed** | Passport, dietary, mobility, allergies |
| 6 | Confirm pickup/dropoff details | Booking owner | Within 48h of **Supplier Confirmed** | Hotel name, time window, contact |
| 7 | Send pre-trip info pack | Booking owner | T-7 days | Triggers **Pre-Trip Sent** |
| 8 | Day-before reconfirmation with supplier | Booking owner | T-1 day, before 17:00 ICT | Both supplier ack + guest reachability |
| 9 | Trip-day reachability check | On-shift agent | Trip day, morning | Guest phone/Zalo on file |
| 10 | Post-trip upsell | Marketing/owner | T+1 day after **Completed** | Per `sop-post-trip.md` |
| 11 | Review request | Marketing/owner | T+3 days after **Completed** | Per `sop-post-trip.md` |
| 12 | Archive booking | Booking owner | T+7 days after **Completed** | Status stays **Completed**; flag `archived=true` |

## Field shape (mirror in emergency sheet)

| Field | Type | Notes |
|---|---|---|
| `booking_id` | string | |
| `lead_id` | string | FK to lead record |
| `status` | enum | one of the seven above |
| `created_at` | timestamp | |
| `product_type` | enum | cruise, tour, multi |
| `product_id` | string | catalogue ref |
| `supplier_id` | string | |
| `supplier_confirmation_number` | string | |
| `trip_start_date` | date | |
| `trip_end_date` | date | |
| `pax_adults` | int | |
| `pax_children_under_6` | int | 50% pricing per direct-bookings doc |
| `pickup_location` | string | |
| `pickup_time_window` | string | |
| `dietary_notes` | text | |
| `mobility_notes` | text | |
| `passport_collected` | bool | |
| `total_price` | money | currency-tagged |
| `deposit_amount` | money | |
| `deposit_paid_at` | timestamp | |
| `balance_due_at` | string | "on arrival" per direct-bookings doc |
| `cancellation_tier_applied` | enum | full, 50, 25, none |
| `pre_trip_sent_at` | timestamp | |
| `day_before_reconfirmed_at` | timestamp | |
| `upsell_sent_at` | timestamp | |
| `review_request_sent_at` | timestamp | |
| `archived` | bool | |
| `notes` | text | |

## Cancellation tiers

Default per `project_direct_bookings.md` (subject to client sign-off):

- 30+ days before trip start → **full refund**
- 15-29 days → **50%**
- 7-14 days → **25%**
- <7 days → **no refund**

`cancellation_tier_applied` is set at the moment of cancellation based on `trip_start_date - canceled_at`.
