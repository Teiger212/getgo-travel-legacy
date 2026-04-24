# Proposals + Post-Booking Traveler Portal

**Status:** Spec. Post-launch build (v1.1 or v1.5 candidate).
**Date:** 2026-04-24
**Decision:** Build both in-house on existing Next.js + Sanity stack. GetGo is a Vietnam travel agency (markup model, partner-operated inventory), so the buyer shape fits Travel Joy/Tern/Travefy on paper — but all three are English-only and block Zalo, which kills them for this market. See `reports/ops-platform-commercial-vs-selfhosted.md`.

---

## Two surfaces, one stack

### Surface 1 — Proposal (pre-booking, high-intent)
After a qualified inquiry, a rep sends a branded itinerary doc with pricing. Today this is ad-hoc email text. Goal: a structured, branded PDF + shareable web link that closes leisure-travel buyers the way Travefy's PDFs close agency clients.

### Surface 2 — Traveler Portal (post-booking)
After a booking confirms, traveler gets a magic-link URL to their trip. Day-by-day schedule, docs, balance due, Ha Long weather, contact card. Replaces the Travefy mobile-app use case without losing the brand surface.

Both share ~70% of the data model — they're two views of the same "trip" document.

---

## Data model

New Sanity schemas:

### `trip` (booking or proposal)
Parent doc holding shared fields across locales.

```ts
{
  name: 'trip',
  fields: [
    { name: 'status', type: 'string', options: ['proposal', 'booked', 'in_progress', 'completed', 'cancelled'] },
    { name: 'token', type: 'string' }, // unguessable slug, 32 chars
    { name: 'twentyLeadId', type: 'string' }, // link back to CRM
    { name: 'primaryLocale', type: 'string' },
    { name: 'leadTraveler', type: 'object', fields: ['name', 'email', 'phone'] },
    { name: 'guestCount', type: 'object', fields: ['adults', 'children'] },
    { name: 'startDate', type: 'date' },
    { name: 'endDate', type: 'date' },
    { name: 'products', type: 'array', of: [{ type: 'reference', to: ['cruise', 'tour'] }] },
    { name: 'pricing', type: 'object', fields: ['currency', 'perPersonTotal', 'grandTotal', 'depositAmount', 'depositPaid', 'balanceDue', 'balanceDueDate'] },
    { name: 'days', type: 'array', of: [{ type: 'tripDay' }] }, // generated from products + customizations
    { name: 'internalNotes', type: 'text' }, // rep-only
    { name: 'expiresAt', type: 'datetime' }, // proposal expiry
    { name: 'acceptedAt', type: 'datetime' }, // when proposal converted to booking
  ]
}
```

### `tripDay` (embedded object type)
```ts
{
  fields: [
    { name: 'dayNumber', type: 'number' },
    { name: 'date', type: 'date' },
    { name: 'title', type: 'string' }, // "Day 1 — Arrival in Hanoi"
    { name: 'blocks', type: 'array', of: ['tripActivity', 'tripTransport', 'tripAccommodation', 'tripMeal', 'tripFreeTime'] },
  ]
}
```

### `tripTranslation` (pattern matches existing cruise/tour translations)
Holds localized `summary`, day titles, custom block copy per locale. Uses the same `coalesce()` fallback pattern as cruise/tour.

**Why Sanity not Postgres:** reps need to edit. Studio's free schema editor beats building a custom admin UI. Traveler-facing copy needs the same i18n treatment as the catalog.

---

## Surface 1: Proposal generation

### Flow
1. Rep opens inquiry in Twenty CRM
2. Rep clicks "Create proposal" → opens `/staff/proposals/new?leadId=XXX` on site
3. Rep picks base products (cruise + tour), customizes days, sets pricing
4. Publishes → generates shareable URL `/trip/[token]` + downloadable PDF
5. Sends URL via Chatwoot (email/WhatsApp/Zalo)
6. Traveler views online proposal, hits "Accept" → status flips `proposal → booked`, triggers deposit payment flow

### PDF generation
- **React-PDF** (`@react-pdf/renderer`) — renders from the same components as the web view. Single source of truth for layout.
- Alternative: Puppeteer + print CSS on `/trip/[token]?format=pdf`. Heavier but allows CSS/Tailwind reuse directly.
- **Decision:** Start with Puppeteer (reuses Tailwind, ships faster). Migrate to React-PDF if cold-start latency on Vercel Functions becomes an issue.

### Branded PDF content (fixed template)
1. Cover: hero image, traveler name, trip dates, GetGo logo
2. Trip overview: map, total duration, guest count, pricing summary
3. Day-by-day pages: day title, activities, meals, accommodation, transport
4. What's included / not included
5. Pricing breakdown + deposit terms
6. Cancellation policy
7. About GetGo + contact card
8. Acceptance block (click link or reply)

### Routes
- `/staff/proposals/new` — rep creates (auth required)
- `/staff/proposals/[id]/edit` — rep edits
- `/trip/[token]` — public proposal/trip view (no auth, token-gated)
- `/api/trip/[token]/pdf` — PDF stream endpoint
- `/api/trip/[token]/accept` — convert proposal to booking

### i18n
`/[locale]/trip/[token]` — rendered in traveler's chosen locale. Rep picks locale at creation. Copy pulls from `tripTranslation`.

---

## Surface 2: Post-booking traveler portal

### Flow
1. Booking confirms (after deposit paid + staff verifies availability — per `project_direct_bookings`)
2. System emails traveler: "Your Vietnam trip is confirmed — view your trip"
3. Link goes to `/trip/[token]` (same URL as proposal, now in `booked` state)
4. Traveler bookmarks or adds to home screen (PWA)

### What they see
- Trip status banner (Booked / In Progress / Completed)
- Countdown to departure
- Day-by-day itinerary (same component as proposal view)
- Balance due widget (if outstanding)
- "Contact your guide" card — WhatsApp + Zalo deep links
- Documents section — vouchers, tickets, visa letter if applicable
- Weather widget for destinations (free: Open-Meteo API)
- Change request form ("need to adjust something?")

### Auth model
- **Magic link only.** Traveler's email from booking.
- Token in URL is the only credential. 32-char unguessable slug (crypto.randomUUID stripped of hyphens).
- Optional: require email re-verification for sensitive actions (cancel, payment).
- No passwords. No account creation. No portal burden.

### Offline (v1.5)
- PWA manifest + service worker caching `/trip/[token]` HTML + assets
- Traveler opens page on hotel wifi, app works offline on the boat
- Don't build this until v1 portal ships and real travelers use it

---

## Integration points

### Twenty CRM
- Trip creation from Twenty lead: n8n webhook → POST to site API → creates Sanity `trip` + returns token + URL
- Trip status changes write back: Sanity webhook → n8n → Twenty lead status update
- Internal notes sync both ways

### Chatwoot
- Rep-sent proposal URL tagged on conversation for context
- "View their trip" button in Chatwoot conversation sidebar (custom attribute)

### Payments (v1.5)
- Deposit flow on proposal acceptance → Stripe/2C2P per entity
- Balance due reminder from portal
- Webhook on payment success → Sanity `depositPaid: true` → staff confirms availability → flips `booked`

### Resend
- Magic link email when trip confirmed
- Proposal expiry reminder (T-3 days)
- Balance due reminder (T-30 days from departure)
- Post-trip review request (T+3 days from end)

All email templates live in `src/lib/email/` (already established for Shortlist email in Phase 27).

---

## Build sequence

### v1.1 (post-launch, ~2 weeks, sales unblocker)
1. Sanity schemas: `trip`, `tripDay`, `tripTranslation` (1d)
2. GROQ queries + mappers (0.5d)
3. Staff proposal builder UI at `/staff/proposals/new` (3d)
4. Public trip view `/trip/[token]` — proposal state (2d)
5. Puppeteer PDF generation (1d)
6. Resend email: proposal delivered + expiry reminder (1d)
7. n8n workflow: Twenty lead → trip create (1d)
8. Rep dogfood + polish (2d)

### v1.2 (~1 week, post-booking portal)
1. Trip view: `booked` state (day-by-day, countdown, docs, contact card) (2d)
2. Weather widget (Open-Meteo, per destination) (0.5d)
3. Magic link email on booking confirm (0.5d)
4. "Contact your guide" WhatsApp/Zalo deep links (0.5d)
5. Change request form → Chatwoot conversation (1d)

### v1.5 (later)
- PWA offline
- Balance due payment via 2C2P/Stripe
- Document uploads (voucher PDFs, visa letters)
- Post-trip review CTA

---

## Risks + call-outs

- **i18n at scale** — generated day content needs to hit 5 locales. Reps can't manually translate every custom itinerary. Options: (a) ship proposal in rep's chosen locale only, traveler picks preferred; (b) DeepL API auto-translate on publish; (c) only auto-localize fixed template copy, leave custom day blocks in rep's locale. **Default: (c) for v1.1.** DeepL if auto-translation quality holds for Vietnam travel copy.
- **PDF rendering cost** — Puppeteer on Vercel Functions = memory-heavy cold starts. Budget ~$5/mo for proposal volume. Reconsider if we hit 500+ proposals/mo.
- **Token security** — 32-char unguessable slug is fine for soft-sensitive trip data. For payment or personal info, layer email OTP re-verification on sensitive actions.
- **Sanity quota** — each trip is ~5-20KB of JSON. At 1000 trips/yr we're nowhere near limits.
- **Proposal expiry UX** — expired proposal should show "This trip plan has expired — contact us to refresh" not 404. Locale-aware redirect back to contact form.
- **Brand continuity win** — unlike Travefy, traveler never leaves our domain. Homepage → inquiry → proposal → booking → trip → review all live under getgotravel.com.vn (or lanternroute.com contingency). That's the strategic win this buys.

---

## Why not Travefy (recap)

| Dimension | In-house portal | Travefy |
|---|---|---|
| i18n (vi/zh/ko/ja) | ✅ native | ❌ English-only |
| Brand surface | ✅ your domain | ❌ travefy.com |
| Customer data | ✅ single source in Sanity + Twenty | ❌ duplicated into Travefy |
| Monthly cost | $0 marginal | $39/mo per rep |
| Build cost | ~3 weeks dev | 0 |
| Offline mobile | ⚠️ PWA later | ✅ native app |
| Polish out of box | ⚠️ you ship it | ✅ best-in-class |
| Fits Vietnam agency + Zalo | ✅ yes | ❌ US/English-only |

The only Travefy advantage is speed-to-first-proposal and native offline app. Speed matters if launch is blocked on this, but it's post-launch, so 3 weeks of dev time vs perpetual SaaS fee + brand loss is easy math.

---

## Open questions for Moti

1. **Currency display** — show USD everywhere, or localize (USD for en, VND for vi, etc.)?
2. **Proposal expiry default** — 14 days? 7? Travefy convention is 14.
3. **Whose name signs the proposal** — "our team," rep's first name, or founders? (Per `project_team_framing`: "our team" is the established pattern — keep it.)
4. **Deposit collection trigger** — on proposal acceptance click, or separate "proceed to deposit" step? Lower friction vs fewer accidental commits.
5. **Zalo rich card** — when sending proposal URL via Zalo, use rich card or plain text? Requires Zalo OA API.
