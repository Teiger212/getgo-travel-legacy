# Phase 25: Payment Processing — 2C2P Integration - Context

**Gathered:** 2026-04-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Add international card deposit collection for cruise/tour bookings via 2C2P payment gateway. The flow is inquiry-based: staff sends a payment link after manual quote. This phase does NOT implement direct book-and-pay from product pages (that requires fixed pricing in Sanity, which doesn't exist yet).

</domain>

<decisions>
## Implementation Decisions

### Payment Scope
- **D-01:** Fixed deposit per product type — not percentage-based. Exact amounts TBD ($100-150 range). No pricing pipeline dependency.
- **D-02:** Own-site payments only. No marketplace listing (Klook/Viator). Keep full margin, handle ops via Zoho.
- **D-03:** Start with cruises, expand to tours once flow is proven.

### Booking Flow
- **D-04:** Inquiry → Quote → Pay Link. Keep current inquiry-based flow. Staff generates 2C2P payment link after manual quote and sends via email/WhatsApp.
- **D-05:** No frontend rebuild of BookingStub or InquirySidebar. Existing components continue collecting inquiry inputs.

### Checkout Experience
- **D-06:** 2C2P Hosted Payment Page (redirect). Zero PCI scope. 2C2P handles card UI, 3DS, compliance.
- **D-07:** Confirmation and failure pages live on the Next.js site (branding controlled).
- **D-08:** Enable Apple Pay / Google Pay via 2C2P for mobile friction reduction (60% mobile traffic).

### Operations / FinOps
- **D-09:** Zoho ecosystem for ops — CRM + Books. Pipeline: 2C2P webhook → Next.js API route → Zoho CRM deal + Zoho Books entry → auto-invoice → email traveler.
- **D-10:** No Sanity booking docs or email-first ops. Zoho is the single source of truth for bookings and accounting.
- **D-11:** Refunds executed via 2C2P merchant portal, reflected in Zoho Books.
- **D-12:** Traveler confirmation is semi-automated — Zoho triggers confirmation email after payment verified.

### Jurisdiction / Tax / Accounting
- **D-13:** VN entity processes directly via 2C2P (gateway mode, not MoR). No Singapore holding entity needed at current revenue scale.
- **D-14:** VAT at 8% on travel services. VAT invoices generated via Zoho Books in VND.
- **D-15:** Deposits recorded as deferred revenue liability in Zoho Books. Revenue recognized when trip departs.
- **D-16:** FX handling: 2C2P settles USD/EUR charges in VND. Book VND received amount, log FX difference to realized FX gain/loss account in Zoho Books.
- **D-17:** Can invoice foreigners in USD/EUR but must show VND equivalent on invoice.

### Claude's Discretion
- API route structure for 2C2P webhook handler (`/api/payments/webhook`)
- 2C2P payload signing/verification implementation details
- Zoho API integration approach (REST API vs SDK)
- Confirmation/failure page design and i18n

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Payment Gateway
- 2C2P Payment Page API documentation (external — fetch during research phase)
- 2C2P webhook/callback specification (external — fetch during research phase)

### Existing Components
- `src/components/cruise/booking-stub.tsx` — Current booking stub UI (date, guests, cabin selector). NOT being modified in this phase, but context for what exists.
- `src/components/shared/inquiry-sidebar.tsx` — Current inquiry CTA sidebar. NOT being modified.
- `src/app/actions/contact.ts` — Existing server action for contact form. Pattern reference for new payment API routes.

### CRM / Accounting
- Zoho CRM API documentation (external — fetch during research phase)
- Zoho Books API documentation (external — fetch during research phase)

### Tax Context
- Vietnam VAT rates 2025-2026: 8% on travel services (through end of 2026)
- VN accounting standards (VAS) for deferred revenue on travel deposits

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `booking-stub.tsx` — Client component with date picker, guest counter, cabin selector. Currently a UI stub with no backend. Will NOT be modified — payment links are sent post-quote, not from this component.
- `inquiry-sidebar.tsx` — Shared sidebar component for product detail pages. CTA links to contact page. No changes needed.
- `src/app/actions/contact.ts` — Server action pattern for form handling. Reference for webhook API route structure.
- Resend email integration — already configured for contact form. Can reuse for payment confirmation emails.

### Established Patterns
- API routes live under `src/app/api/`
- Server actions in `src/app/actions/`
- Sanity fetch wrapper pattern in `src/sanity/lib/fetch.ts`
- i18n: all user-facing pages need 5-locale support

### Integration Points
- New API route: `/api/payments/webhook` — receives 2C2P callbacks
- New API route: `/api/payments/create` — generates 2C2P payment link (called by staff/admin)
- New pages: `/[locale]/payment/confirmation` and `/[locale]/payment/failed` — post-checkout return URLs
- Zoho CRM API integration — new server-side module
- Zoho Books API integration — new server-side module

</code_context>

<specifics>
## Specific Ideas

- Klook/Viator model researched and explicitly rejected — own-site payments with 2C2P at ~4% fees vs marketplace at 15-25% commission
- 2C2P settles T+2/T+3 (much better than Klook's 30-60 day holdback)
- Apple Pay / Google Pay via 2C2P for mobile checkout friction reduction
- Zoho ecosystem (CRM + Books) chosen as the ops/finops backbone — not Sanity, not email-first

</specifics>

<deferred>
## Deferred Ideas

- **Direct book-and-pay from product pages** — requires fixed pricing in Sanity for all products. Separate phase once pricing is standardized.
- **Marketplace listing (Klook/Viator)** — user chose own-site only for now. Revisit if discovery/traffic is a bottleneck.
- **VNPay integration for domestic customers** — mentioned in earlier research. Separate phase for Vietnamese customer payment flow.
- **Sanity Studio booking dashboard** — if Zoho CRM proves insufficient for booking management at scale.
- **Singapore holding entity** — only relevant if revenue exceeds ~$200K/yr or VN banking restrictions cause issues.

</deferred>

---

*Phase: 25-payment-processing-2c2p-integration-for-international-card-deposits*
*Context gathered: 2026-04-04*
