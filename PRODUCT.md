# Product

## Register

brand

This is a content + marketing site for a Vietnam travel agency. The design IS the product — travelers form their entire impression of the operator from the site itself. Staff routes (`/staff/*`) exist but are out of scope for the design register. The cruise/tour detail pages, listings, homepage, and blog are all brand surfaces.

## Users

International travelers researching Vietnam travel experiences — Ha Long Bay cruises, guided tours, and multi-destination packages. Mix of Western (English, German, French language preference defaults to English) and Asian markets (Vietnamese diaspora, Korean, Japanese, Chinese). Arrive primarily via organic search.

**Context when using:**
- ~60% on mobile, typically at home or in transit
- Dreaming / research phase, not booking phase — decision cycle spans 14–60 days across multiple sessions
- Comparing 3–5 operators across browser tabs
- Often outside Vietnam, in a different timezone from the team

**Job to be done:** Confidently choose the right Vietnam travel experience without fear of scams, quality mismatch, or overpaying. The decision is high-stakes (1–2 week vacation + ~$500–3,000 spend) but low-information (most travelers have never been to Vietnam).

## Product Purpose

Help travelers discover, compare, and inquire about curated Vietnam travel experiences — positioned as a knowledgeable local friend, not a faceless booking engine.

The site:
- Showcases cruises and tours with editorial photography and honest descriptions (including limitations)
- Surfaces operator-level trust signals (3+ years of real Google Maps and TripAdvisor ratings from the physical street agency)
- Captures inquiries (no direct booking flow at launch; deposit-based booking deferred post-launch)
- Educates via long-form blog content for SEO and trip-planning depth

Success = high-quality inquiries (clear date / guest count / cabin preference) the team can turn into bookings, plus organic-search authority in long-tail Vietnam travel queries.

## Brand Personality

**Friendly, Authentic, Expert** — an approachable local guide who has sailed every vessel they recommend.

- **Voice**: Conversational but professional. Second person, present tense, active voice.
- **Tone**: Genuinely enthusiastic, grounded in specifics, never salesy. Specificity beats superlatives — "Princess Suite, 30 m², floor-to-ceiling windows, sea view from your bed" lands harder than "luxurious accommodation."
- **CTAs**: Low-pressure. "Find your cruise", "Compare options", "Talk to our team."
- **Self-reference**: "Our team" — never "I" or named-founder personalization (hiring is imminent; copy can't promise specific people).
- **Emotional goals**: confidence + anticipation. The traveler should close the tab feeling "I trust these people and I want to be on this boat."

## Anti-references

**What we must NOT look like, with examples and the reason:**

- **Cheap Vietnamese tour sites** (e.g. typical viator-reseller pages, Halong-Cruise-Booking.com clones): cluttered above-the-fold, blinking "limited time" badges, fake urgency, AI-upscaled photos, contact-form-as-popup. Reason: these are the exact sites travelers are *afraid* of, and the visual association is fatal.
- **Booking.com / Agoda**: corporate, data-heavy, dense pagination, no soul, identical card grids. Reason: optimized for transaction, not consideration. We're a consideration-stage funnel.
- **Luxury concierge sites** (Abercrombie & Kent, A&K, Black Tomato): aspirational to a fault, gated pricing, "request a consultation" everywhere. Reason: we're accessible-luxury, not gatekept-luxury. Pricing is visible.
- **Over-designed agency sites**: parallax overload, full-bleed video autoplay on every section, hero count-up metrics, scroll-jacking. Reason: style-over-substance reads as compensating; our destination already sells itself.
- **Saturated AI-startup template aesthetics**: gradient text, glassmorphism cards, neon-on-dark, hero metric grids. Reason: AI-slop tells. See `docs/DESIGN.md` for the full reject list.

## Strategic Design Principles

1. **Trust through transparency.** Show real photos, honest descriptions including limitations, all-inclusive pricing. Let concrete proof do the talking — never lean on "avoid scams" or "scam-free" framing (the implication is more damaging than the assurance).
2. **Let the destination sell itself.** Ha Long Bay, Lan Ha Bay, Hoi An, the Mekong are visually stunning. The UI's job is to get out of the way: generous whitespace, full-bleed imagery, minimal chrome over photography.
3. **Mobile-first, always.** 60% of traffic is mobile, mostly in dreaming mode. Sticky inquiry CTAs, sheet-based interactions, 44px touch targets, tap-to-call WhatsApp / phone.
4. **Content over chrome.** Every UI element must serve the content. No decoration for decoration's sake. No cards-in-cards. No gratuitous gradients.
5. **Editorial rhythm.** Vary section spacing, vary card density, vary image sizes. Identical repeating grids feel like a database dump; rhythm signals editorial care.
6. **Accessibility serves SEO first.** Semantic HTML, alt text, crawlable links — these matter because Google + AI answer engines reward them, not as a compliance checkbox. WCAG keyboard / screen-reader compliance is desirable but not the lead priority.

## Accessibility & Inclusion

- Sufficient contrast on image overlays (text-over-photo is common on this site)
- `prefers-reduced-motion` respected — show content immediately, no animation
- Crawlable semantic HTML (matters for SEO and AI answer engines)
- Keyboard navigation and screen-reader behavior: nice-to-have, not blockers

## Locale & Internationalization

Launches with **English + Vietnamese** at parity. Chinese / Korean / Japanese translation docs are scaffolded but content-deferred for ~1–2 months post-launch. All design decisions must hold up under both EN and VI text expansion (VI runs ~15–25% longer than EN on average).

## Context: Operating Reality

(Notes that affect design decisions but aren't strategy themselves.)

- **GetGo Travel is a real, jointly-owned travel agency** (Moti + Vietnamese partners Đặng Văn Hinh) with a physical street office in Hanoi and 3+ years of operating history. It is NOT a DMC, a marketplace, or an AI-startup. Brand voice and trust signals reflect that.
- Booking is **inquiry-only at launch.** Direct deposit-based booking is post-launch (Phase 23). Keep booking UI buildable but hidden via flag.
- Email lives on `getgotravel.com.vn` (ImprovMX inbound, Resend outbound). Brand emails use `getBrandEmail()` resolver — never hardcoded.
- Homepage H1 uses "Lantern Route" as a metaphor. Any future rebrand requires rewriting it.
