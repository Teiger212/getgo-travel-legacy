# Operations Manual

The how-we-actually-run-the-business docs. Phase 0 of the self-hosted ops platform rollout (`~/.claude/plans/twinkling-cooking-raccoon.md`). These run the team today on manual process; in Phase 1+ they become the source-of-truth for Twenty CRM pipelines, Chatwoot agent rules, and n8n workflows.

## Index

### Reference
- [`lead-stages.md`](./lead-stages.md) — Pipeline definition (New → Contacted → Qualified → Quoted → Won/Lost/Stale)
- [`booking-checklist.md`](./booking-checklist.md) — Per-booking task list and SLAs
- [`response-sla.md`](./response-sla.md) — First-touch response commitments per channel
- [`channel-policy.md`](./channel-policy.md) — Where to reply, where not to

### SOPs (one page each, action-first)
- [`sop-new-inquiry.md`](./sop-new-inquiry.md) — Inbound lead from any channel
- [`sop-booking-confirmation.md`](./sop-booking-confirmation.md) — Lead → confirmed booking
- [`sop-pre-trip.md`](./sop-pre-trip.md) — 7/3/1 days before trip
- [`sop-post-trip.md`](./sop-post-trip.md) — After completion
- [`sop-walk-in.md`](./sop-walk-in.md) — Foot traffic from the Old Quarter shop

## Operational artifact

**Emergency Sheet:** _`<paste Google Sheet link here once created>`_

Three tabs:
- **Leads** — columns mirror `lead-stages.md` field names exactly
- **Bookings** — columns mirror `booking-checklist.md` field names exactly
- **Channel-down log** — when Chatwoot/CRM/Zalo bridge are unavailable; reconciled next morning

The sheet is the fallback substrate for everything when tooling is down. In Phase 1, columns paste straight into Twenty CRM with no remap.

## Owner

Founder owns review and updates. Any team member can propose edits via PR. SOPs change when reality changes — if a doc says something the team doesn't actually do, fix the doc or fix the practice, but don't leave the gap.

## Phase-0 gate

Any team member can explain the lead → booking → trip flow end-to-end without referencing this directory.
