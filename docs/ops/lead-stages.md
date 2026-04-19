# Lead Stages

Pipeline lifted from `~/.claude/plans/twinkling-cooking-raccoon.md`. Every inbound contact lives in exactly one stage at any time. Stage transitions are the audit trail.

```
New → Contacted → Qualified → Quoted → Won / Lost / Stale
```

## Stages

### New
- **Entry:** Inbound contact from any channel (website form, Zalo, WhatsApp, FB, email, walk-in) creates the lead record.
- **Exit:** First human reply sent.
- **Owner:** On-shift agent (per `response-sla.md` rotation).
- **Max time-in-state:** Per `response-sla.md` first-touch SLA. Past SLA → flag in daily standup.

### Contacted
- **Entry:** First human reply sent. Captures channel, language, rough trip interest.
- **Exit:** Enough info to recommend something specific (destination, dates, pax, budget range).
- **Owner:** Same agent who first replied (sticky).
- **Max time-in-state:** 48 hours. Past 48h with no reply from guest → move to **Stale**.

### Qualified
- **Entry:** Pax, dates (or window), budget tier, and at least one product of interest (cruise/tour/multi) are known.
- **Exit:** Quote sent (cabin/tour selection + total + deposit + cancellation terms).
- **Owner:** Same agent.
- **Max time-in-state:** 24 hours from qualification to quote.

### Quoted
- **Entry:** Quote delivered to guest.
- **Exit:** Guest accepts (→ **Won**) or declines/ghosts (→ **Lost** or **Stale**).
- **Owner:** Same agent.
- **Max time-in-state:** 7 days. Past 7 days with no response → **Stale** (with one nudge attempt at day 3).

### Won
- **Entry:** Guest accepts the quote AND deposit is committed (verbal confirmation acceptable; deposit collection follows in `sop-booking-confirmation.md`).
- **Exit:** Booking record opened. Lead is now the Contact attached to a Booking.
- **Owner:** Booking ownership transfers per booking checklist.

### Lost
- **Entry:** Guest declines, picks a competitor, or trip dies for a known reason.
- **Required:** A `lost_reason` from the taxonomy below.
- **Owner:** Last-active agent records the reason.

### Stale
- **Entry:** Past max time-in-state with no resolution and no clear "lost" signal.
- **Exit:** Guest re-engages (→ back to **Contacted**) or 30 days pass (→ **Lost** with reason `ghost`).
- **Owner:** No active owner. Surfaces in weekly stale-leads review.

## Lost-reason taxonomy

Pick exactly one. If multiple apply, pick the *first* blocker that killed the deal.

- **price** — quote was over their budget
- **dates** — couldn't accommodate their travel window
- **supplier** — operator unavailable for the requested experience/dates
- **ghost** — no response after multiple follow-ups (default for Stale → Lost auto-promotion)
- **bad-fit** — wrong product type (e.g. they wanted backpacker, we sell premium)
- **other** — anything else; requires a free-text note

## Field shape (mirror in emergency sheet)

| Field | Type | Notes |
|---|---|---|
| `lead_id` | string | sequential or uuid |
| `created_at` | timestamp | |
| `stage` | enum | one of the seven above |
| `first_touch_channel` | enum | website_form, zalo, whatsapp, facebook, email, walk_in |
| `first_touch_source` | string | utm_source or "direct" / "referral" / "walk_in" |
| `latest_channel` | enum | most recent reply channel |
| `owner` | string | agent name |
| `name` | string | optional in **New**, required by **Qualified** |
| `phone` | string | one of phone/whatsapp/zalo required |
| `whatsapp` | string | |
| `zalo` | string | |
| `email` | string | |
| `language` | enum | en, vi, zh, ko, ja |
| `pax` | int | |
| `travel_window` | string | e.g. "early May 2026" |
| `interest` | string[] | cruise, tour, multi-destination, other |
| `budget_tier` | enum | tight, mid, premium, unspecified |
| `next_action_date` | date | populated on every stage transition |
| `lost_reason` | enum | required when stage = Lost |
| `notes` | text | |

These field names are reused verbatim in the emergency sheet so the Phase 1 cut-over to Twenty CRM is a paste, not a remap.
