# Response SLA

What "responsive" means in concrete numbers. Beat these or flag in standup.

## Definition

**Response time** = timestamp of *first human reply* minus timestamp of inbound contact. Auto-acknowledgments do **not** count. Read receipts do **not** count.

## First-touch SLA per channel

| Channel | Business-hours SLA | After-hours SLA |
|---|---|---|
| Walk-in | Immediate (in-person) | n/a |
| Zalo | 30 min | Next business day, before 10:00 ICT |
| WhatsApp | 30 min | Next business day, before 10:00 ICT |
| Facebook Messenger | 1 hour | Next business day, before 10:00 ICT |
| Website contact form | 2 hours | Next business day, before 10:00 ICT |
| Email | 4 hours | Next business day, before 12:00 ICT |

Business hours: **08:00–20:00 ICT, 7 days/week** (travel inquiries don't respect Mondays). Out-of-hours coverage is best-effort; the next-business-day floor is the hard commitment.

## Owner rotation

The on-shift agent owns first-touch across all channels during their shift. After first reply, the conversation is **sticky** to that agent — they own all follow-ups until the lead reaches **Won** / **Lost** / **Stale**.

Out-of-hours: nobody is on shift. Auto-acknowledgments (where configured) tell the guest when to expect a human reply.

## Escalation thresholds

| Trigger | Action |
|---|---|
| First-touch SLA missed | Flag in next standup; on-shift agent writes a one-line reason in the lead notes |
| Quote not sent within 24h of **Qualified** | Booking owner pings founder |
| Lead in **Quoted** > 7 days with no nudge sent | Auto-flagged in weekly review; one nudge attempt then → **Stale** |
| Booking checklist task past SLA | Booking owner pings founder same day |
| Day-before reconfirmation not done by 17:00 ICT | Founder takes over; treat as P1 incident |

## Out-of-hours auto-acknowledgments (Phase 2+)

When Chatwoot is live (Phase 2), out-of-hours messages get a single auto-reply:

> Hi — thanks for reaching out to Lantern Route. Our team is offline right now (it's after 20:00 in Hanoi). We'll get back to you in the morning, before 10:00 ICT. For urgent same-day support, please call **`<phone TBD>`**.

In Phase 0, auto-acks aren't wired — out-of-hours messages just wait for next-business-day reply per the table above.

## What this is not

- Not a customer-facing promise. Don't publish these numbers on the website without founder sign-off.
- Not a guarantee. Misses get logged, not punished.
- Not the only metric — quality of first reply matters as much as speed. A 25-minute "got it, looking into it" beats a 5-minute templated brush-off.
