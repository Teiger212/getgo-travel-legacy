# Feature Research

**Domain:** Vietnam travel agency website (cruise + tour + packages)
**Researched:** 2026-03-22
**Confidence:** HIGH

## Context: What's Already Built

Before diving into what's missing, the site is more complete than a typical travel agency
at this stage:

- Cruise listing + detail pages (with image gallery, itinerary accordion, cabin types, booking CTA)
- Tour listing + detail pages (with inclusions/exclusions, FAQ accordion, sticky booking card)
- Blog listing + detail
- Explore/interactive map (Vietnam SVG, region drill-down — in progress)
- About (team + testimonials)
- Contact (form layout, contact info — but form does not submit)
- 5-locale i18n throughout
- SEO: JSON-LD, hreflang, OG
- Google Analytics active
- Zoho CRM env vars configured but not wired

**Critical gaps:** Contact form is dead (no submission), no booking/inquiry flow, no packages
product type, trust signals are thin on detail pages.

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist on any legitimate travel agency site. Missing these triggers
scam anxiety — the #1 barrier for this audience.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Working contact form | Every site has one; a broken form signals the business isn't real | LOW | Form HTML exists; needs server action + email/CRM wiring. Zoho CRM already configured |
| Inquiry/booking flow on product pages | Travelers want to "request a quote" or "book now" from cruise/tour detail pages; a dead CTA kills conversions | MEDIUM | Cruise detail has a booking card; needs wiring. Model decision required: inquiry email, Zoho lead, or redirect to external |
| WhatsApp / direct contact link | Southeast Asia travel — WhatsApp is universal; missing it feels unprofessional | LOW | Phone number exists in contact info. Add floating WhatsApp button and/or inline CTAs on product pages |
| Response time expectation | Travelers submitting inquiries need to know when to expect a reply | LOW | Add "We reply within X hours" copy near form CTAs; easy content win |
| Trust signals on product pages | Reviews, ratings, certifications visible where purchase decisions happen | MEDIUM | Homepage has testimonials; cruise cards show star ratings. Product detail pages need inline review quotes and/or TripAdvisor badge |
| Clear pricing transparency | All-inclusive vs. not? What's excluded? Scam anxiety peaks around hidden costs | LOW | Cruise schema has price + cabinTypes. Need explicit "what's included/excluded" section on all product pages (tours already have inclusions/exclusions; cruises may not) |
| SSL + security signals | Padlock is assumed; absence (or broken visuals) causes immediate distrust | LOW | Already handled via security headers. Non-issue if deployment is correct |
| Google Maps embed on contact | Users expect to see a real office location | LOW | Contact page has a grey placeholder box. Replace with actual Google Maps embed |
| Privacy policy / terms | Required for GDPR, required for form submissions, required to look legitimate | MEDIUM | No page exists. Need /privacy and /terms pages at minimum. Can be CMS-driven |
| 404 + error pages | Broken links on a travel site erode trust | LOW | 404 exists at root. Needs locale-aware 404 within [locale] segment |

### Differentiators (Competitive Advantage)

Features that create real competitive distance from generic Vietnamese tour sites and
faceless OTA aggregators. Aligned with the "knowledgeable local friend" brand.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Packages product type | Multi-day Vietnam itineraries (flights + hotels + tours bundled) differentiate from cruise-only or tour-only operators | HIGH | Needs new Sanity schema (parent+child), listing page, detail page, pricing model. Can reuse tour schema as starting point |
| Contextual inquiry pre-fill | When user clicks "Inquire" on a specific cruise/tour, form pre-fills product name + dates — feels personal, reduces friction | LOW | Pass query params to contact form or use a modal/sheet inquiry form inline. Highly effective, low cost |
| Itinerary day-by-day visualization | Visual timeline or map path showing multi-day tour route — replaces wall-of-text | MEDIUM | Tours have itinerary content; needs a visual component. Differentiating vs. most Vietnam sites |
| Region explore → product connection | Interactive map (in progress) connects regions to tours/cruises, turning browsing into discovery | MEDIUM | Explore page is being built; ensure deep-link from region to filtered tour listing works end-to-end |
| "Best for" matching on product cards | "Best for couples / families / adventure seekers" tag on cards helps travelers self-qualify | LOW | Can be a Sanity field (array of tags) + rendered badge. Reduces choice paralysis |
| Comparison between cruises | Side-by-side cabin type / price / duration comparison — common in cruise booking, rare in Vietnam niche | HIGH | Complex UI + data model. Strong differentiator but high effort; defer to v1.x |
| Expert blog with in-page CTAs | Blog posts that organically link to relevant cruises/tours (e.g., "Best Ha Long Bay Cruises for Families" → links to filtered listings) | MEDIUM | Blog exists but CTAs within posts aren't wired to products. Requires inline CTA component + Sanity portable text customization |
| Real-time or async availability hint | "Limited availability for March" or "High demand" badge drives urgency authentically (no fake countdown timers) | MEDIUM | Needs either manual CMS field ("availability note") or future integration with booking system. Even a manual field is valuable |
| Locale-aware WhatsApp number | Korean/Japanese travelers expect KakaoTalk/LINE links, not just WhatsApp | LOW | Add locale-specific messenger links in contact info (configurable in siteSettings schema) |
| Video embeds on cruise/tour detail | YouTube embed showing actual experience — dramatically increases conversion confidence | LOW | Already in Out of Scope list for hosting, but embedding YouTube/Vimeo is trivially supported and explicitly not excluded |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Live chat widget (Intercom, Crisp, etc.) | Instant response expectation from travelers | Adds JS weight, requires staffing 7 days/week, generic widgets feel impersonal, conflicts with "local friend" brand | WhatsApp deep-link is faster, more personal, already on travelers' phones |
| Fake urgency / countdown timers | "Only 3 spots left!" — common on cheap Vietnam sites | Exactly what DESIGN.md calls an anti-reference. Destroys trust with the Western audience. | Honest availability notes ("High season — book 2 weeks ahead") from CMS field |
| User accounts / wishlists | Travelers want to save/compare options | Long auth complexity for marginal v1 value; 14-60 day decision cycle doesn't need accounts | Browser-local favorites via localStorage (simple, no auth) or just good social sharing |
| On-site payment / checkout | Full booking without leaving site | Payment processing complexity (PCI compliance, Vietnamese banking regulation, currency), fraud risk, high maintenance | Inquiry flow → agency handles payment offline or via trusted third-party link |
| Aggregator-style price comparison | Show prices from multiple operators | Creates race-to-bottom, commoditizes the agency, requires data agreements with operators | Curated selection with editorial context — the agency's value is curation, not breadth |
| Review platform integration (pull from TripAdvisor API) | Show external reviews for credibility | TripAdvisor API is costly and rate-limited; scraped data has ToS issues | Manually curated testimonials in Sanity CMS + badge/link to TripAdvisor profile |
| Multi-language AI chat | Travelers could ask questions in any language | LLM API costs at scale, hallucination risk on booking details (prices, availability), brand control issues | Human-handled WhatsApp with locale-specific messaging; blog FAQ content for common questions |

---

## Feature Dependencies

```
Inquiry/booking flow
    └──requires──> Working contact form (server action + email delivery)
                       └──requires──> Form validation (client-side + server-side)
                           └──requires──> Error/success state UI

Contextual inquiry pre-fill
    └──requires──> Inquiry/booking flow
    └──requires──> Product pages have "Inquire" CTA that passes context

Packages product type
    └──requires──> Sanity schema (package + packageTranslation)
    └──requires──> Listing page (/packages)
    └──requires──> Detail page (/packages/[slug])
    └──requires──> i18n translations for "packages" namespace
    └──enhances──> Explore map (packages can be filtered by region)

Expert blog CTAs ──requires──> Blog portable text CTA component
                  └──enhances──> Tour/cruise detail pages (related content links)

"Best for" tags ──requires──> Sanity field addition (low risk)
                └──enhances──> Product card filtering (region explore)

Locale-aware messenger links
    └──requires──> siteSettings schema extension (messenger fields per locale)
    └──enhances──> Contact page + product page CTAs

Availability hint ──requires──> Sanity field (manual CMS control, simplest approach)
                  └──enhances──> Product cards + detail pages

Privacy policy / Terms
    └──required by──> Contact form (must reference policy before submission)
    └──required by──> GDPR compliance for EU visitors (Western audience)
```

### Dependency Notes

- **Inquiry flow requires working contact form:** The contact form server action is the
  foundation for all conversion flows. It must exist before contextual pre-fill, product
  page CTAs, or Zoho CRM integration can be built on top.

- **Packages requires schema before UI:** The Sanity schema must be defined and populated
  before listing/detail pages have meaningful content. Schema is fast; content population
  takes time.

- **Privacy policy required before form launch:** Submitting user data (name, email, phone)
  without a linked privacy policy is a GDPR liability. The form must not go live without it.

- **CRM integration (Zoho) enhances but does not block inquiry flow:** Email delivery to
  the agency inbox is sufficient for v1. Zoho lead creation is a v1.x enhancement once
  volume justifies the integration complexity.

---

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to launch with confidence and not lose credibility.

- [ ] Working contact form — email delivery to agency inbox via server action (Resend or
      nodemailer). Zoho CRM can follow.
- [ ] Inquiry CTA on cruise + tour detail pages — links to contact form with product
      name pre-filled via query param. Even simple is fine.
- [ ] WhatsApp deep-link button — floating or prominent on mobile. Trivial to add, huge
      trust signal for SE Asian and Western travelers alike.
- [ ] Google Maps embed on contact page — replace placeholder with actual embed.
- [ ] Privacy policy page — bare minimum legal coverage for form submissions.
- [ ] Packages product type — Sanity schema + listing + detail pages. Core product
      expansion the client needs.
- [ ] "What's included/excluded" section on cruise detail — tours have it; cruises need
      parity.
- [ ] Locale-aware 404 within [locale] segment — currently the root 404 doesn't respect
      locale context.

### Add After Validation (v1.x)

Add once core flows are working and conversion patterns are understood.

- [ ] Zoho CRM lead creation on form submission — add once email delivery is confirmed
      working and volume warrants CRM tracking.
- [ ] Contextual inquiry sheet/modal on product pages — upgrade from query-param link to
      inline slide-over sheet with product context pre-filled.
- [ ] "Best for" traveler type tags — Sanity field + card badge. Add once product catalog
      is populated and editorial differentiation matters.
- [ ] Availability notes field in CMS — simple Sanity text field on cruise/tour. Adds
      authentic urgency once content team is managing it.
- [ ] Blog post inline CTAs — portable text component that links to related products.
      Add once blog has meaningful traffic.
- [ ] Locale-specific messenger links in site settings — add KakaoTalk (ko) and LINE (ja)
      once non-English locales are being actively promoted.
- [ ] Video embed support on product detail pages — YouTube embed via portable text or
      dedicated field. Add once agency has video assets.
- [ ] Terms of service page — privacy policy first, terms when booking flow is live.

### Future Consideration (v2+)

Defer until product-market fit is established and conversion patterns are clear.

- [ ] Cruise comparison feature — side-by-side cabin/price/duration table. High effort,
      validate demand first.
- [ ] Browser-local favorites — localStorage-based "save" without accounts. Defer until
      session length data suggests multi-session research is happening.
- [ ] Itinerary route map visualization — animated SVG or Google Maps path for multi-day
      tours. Compelling differentiator but significant build complexity.
- [ ] Advanced filtering (departure dates, group size) — add when product catalog is
      large enough to need it.
- [ ] Structured availability calendar — requires backend booking state, not just CMS fields.

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Working contact form | HIGH | LOW | P1 |
| WhatsApp deep-link | HIGH | LOW | P1 |
| Inquiry CTA on product pages | HIGH | LOW | P1 |
| Privacy policy page | HIGH (legal) | LOW | P1 |
| Google Maps on contact | MEDIUM | LOW | P1 |
| Packages product type | HIGH | HIGH | P1 |
| Locale-aware 404 | MEDIUM | LOW | P1 |
| Cruise inclusions/exclusions parity | MEDIUM | LOW | P1 |
| Zoho CRM lead creation | MEDIUM | MEDIUM | P2 |
| Contextual inquiry modal/sheet | HIGH | MEDIUM | P2 |
| "Best for" tags | MEDIUM | LOW | P2 |
| Availability notes in CMS | MEDIUM | LOW | P2 |
| Blog inline CTAs | MEDIUM | MEDIUM | P2 |
| Locale-specific messenger links | MEDIUM | LOW | P2 |
| Video embeds | HIGH | LOW | P2 |
| Terms of service page | LOW | LOW | P2 |
| Cruise comparison | HIGH | HIGH | P3 |
| Favorites (localStorage) | LOW | MEDIUM | P3 |
| Itinerary route map | MEDIUM | HIGH | P3 |
| Availability calendar | HIGH | HIGH | P3 |

**Priority key:**
- P1: Must have for launch
- P2: Should have, add when possible
- P3: Nice to have, future consideration

---

## Competitor Feature Analysis

| Feature | Typical cheap Vietnam sites | OTA aggregators (Booking.com, Viator) | Our Approach |
|---------|----------------------------|-----------------------------------------|--------------|
| Booking flow | Redirect to WhatsApp or dead form | Full on-site checkout with payment | Inquiry form → agency closes via WhatsApp/email. Trust > convenience at this stage |
| Product photography | Low quality, often stock or stolen | User-uploaded, inconsistent | Editorial, curated, high quality. Let photography sell the destination |
| Reviews | Fake or missing | Star ratings + volume (often gamed) | Curated testimonials in CMS + TripAdvisor badge link. Quality over quantity |
| Pricing | Vague, "from X" with hidden fees | Per-unit pricing with dynamic availability | All-inclusive pricing with clear inclusions/exclusions table |
| Urgency signals | Fake countdown timers, "10 people viewing" | "Only 2 left" (sometimes real) | Honest availability copy ("High season — book ahead") from CMS |
| Trust signals | None or fake certificates | Verified reviews, partner logos | Team photos, specific credentials, honest limitations |
| Multi-language | Machine-translated or missing | Good for major languages | 5 locales with proper translation quality |
| Packages / multi-day itineraries | Rarely structured well | Present but generic | Curated Vietnam itineraries with editorial context — differentiator |
| Contact | WhatsApp only, no office address | Hidden behind ticket system | Transparent: office address, phone, WhatsApp, email, operating hours |

---

## Sources

- Codebase analysis: `.planning/PROJECT.md`, `.planning/codebase/ARCHITECTURE.md`,
  `.planning/codebase/INTEGRATIONS.md`
- Existing page analysis: `contact/page.tsx`, `cruises/[slug]/page.tsx`,
  `tours/[slug]/page.tsx`
- Domain context: CLAUDE.md, DESIGN.md (brand, user, anti-references)
- Known integrations: Zoho CRM (configured, unused), Google Analytics (active)
- Industry pattern analysis: Vietnam travel agency norms vs. editorial travel brand standards

---
*Feature research for: Vietnam travel agency website (GetGo Travel)*
*Researched: 2026-03-22*
