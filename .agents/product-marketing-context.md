# Product Marketing Context

*Last updated: 2026-04-15*
*Draft v1 — auto-generated from codebase. Sections marked **CONFIRM** need user input.*

## Product Overview

**One-liner:** A Hanoi-based travel agency that curates Vietnam cruises, tours, and itineraries — every trip personally taken by the team before it goes on the site.

**What it does:** Lantern Route curates Ha Long Bay cruises, multi-day guided tours across Vietnam (and Cambodia), and custom multi-destination itineraries. The Hanoi-based team has personally taken every itinerary they sell — checking cabins, food, guides, pace, and whether the real trip matches what's advertised. Travelers get all-inclusive transparent pricing, real photos, real platform-verified reviews, and a real person on email/WhatsApp/Zalo during Hanoi hours.

**Product category:** *(how customers search for the shelf you sit on)*
- "Vietnam tour agency" / "Vietnam travel agency"
- "Ha Long Bay cruise booking"
- "Vietnam guided tour"
- "Vietnam itinerary planner"
- Adjacent shelf: bespoke / curated travel agency (vs. OTA marketplace)

**Product type:** Service (travel agency) with a digital storefront. Not a marketplace, not pure SaaS.

**Business model & pricing:** Inquiry-based today (no live checkout). Direct booking is in build — per `project_direct_bookings.md` memory: 25% deposit, per-person pricing, tiered cancellation, progressive onboarding. Payment processing per `project_payment_processing.md`: cash/QR for domestic guests, 2C2P planned for international card deposits. Per-trip price ranges from ~$60–$300+/guest based on cabin/duration. **Margin model: CONFIRM** (markup over operator wholesale, fee per booking, both?).

---

## Target Audience

**Target travelers:** International travelers in the dreaming → research phase, planning a Vietnam trip 14–60 days out. Heavy mobile (60% of traffic). Mostly Western (US, UK, AU) and East Asian (KR, JP, CN). Some Vietnamese diaspora.

**Decision-makers:** B2C — usually a single traveler or couple deciding together. Family travelers (parents) and small group organizers (friend groups, multi-gen) are secondary segments. Decision cycle spans multiple sessions across weeks; mobile research → desktop final-decision is common.

**Primary use case:** "I'm planning a Vietnam trip and want one source I can trust to pick the right operators for me."

**Jobs to be done:**
1. **Pick a Ha Long Bay cruise** that matches my taste, budget, and pace — without spending three weekends comparing 50 boats
2. **Plan a multi-day Vietnam itinerary** that hits the destinations I want with a sensible flow between them
3. **Get a real human answer** to specific questions (cabin type, season, what's actually included) before booking

**Use cases / scenarios:**
- Couple's honeymoon — wants a luxury cruise, will spend the time researching
- Family of 4 with kids — needs family-suitable itinerary, safe boats
- Solo / first-time backpacker — budget cruise, wants to avoid the obvious tourist traps
- Multi-gen group / friend group — wants a private guide, customizable itinerary
- Returning traveler ("I did Hanoi+Halong last time, want to see Sapa / Hoi An / Mekong this time")

---

## Personas

B2C, single buyer in most cases. Skipping the multi-stakeholder grid. Two informal persona shorthands:

- **The Deep Researcher** — comparing operators across multiple sessions, reading reviews, sweating the details. Wants concrete specifics (what's the cabin actually like, who's the guide, what's the day-by-day pace). Will pay more for the option that looks most considered.
- **The Time-Poor Curator** — knows what they want, doesn't want to compare 50 operators. Wants a curated shortlist with a clear recommendation. "Just tell me which 3 to look at and which 1 you'd pick."

Both personas favor concrete detail, real photos, real reviews, and a real person on the other end of the inbox.

---

## Problems & Pain Points

**Core problem:** Vietnam has a huge operator marketplace and travelers can't tell which 5 to actually look at. The default options either flood you with noise (Klook, TripAdvisor, dozens of small agency sites that all look the same) or charge a premium for distance (UK/AU agencies). What's missing: a curated shortlist from someone who's actually been on the trips and lives in the country.

**Why alternatives fall short:**
- **Booking.com / Klook / Viator / GetYourGuide** — list-anything-for-commission marketplaces. No vetting, no relationship, generic copy, no on-the-ground knowledge.
- **Audley / Enchanting Travels / Intrepid** — credible but expensive, distant (UK/AU based), and the person planning your itinerary hasn't been on the boat in 2 years.
- **TripAdvisor reviews alone** — too noisy to filter, doesn't tell you which boat actually fits your trip, doesn't give you a person to ask follow-up questions.
- **Other small Hanoi agencies** — quality varies wildly and there's no quick way to tell which ones to trust from the outside.

**What it costs travelers:**
- Wrong cruise / wrong cabin = a less-good memory on a once-in-a-lifetime trip
- Mismatched pacing = half the days on a bus instead of where they wanted to be
- Surprise costs at check-in = the trip ends up 30–50% over the budget they planned
- Hours of comparison work = research-phase fatigue, decisions postponed, sometimes the trip just doesn't get booked

**Emotional tension:** Excitement about the trip ("we're really going to Vietnam") meeting decision fatigue ("I've looked at 40 cruises and they all blur together"). The unlock is *making the decision easier*, not making the worry louder.

---

## Competitive Landscape

**Direct competitors:**
- **Indochina Today Travel** (`indochinatodaytravel.com`) — Hanoi-based small agency, broad Vietnam catalogue. Falls short: cluttered DOM, weaker copy, harder to tell what's curated vs. comprehensive.
- **Other small Hanoi agencies** — many exist; quality and design vary wildly, no consistent signal to a first-time visitor.

**Secondary competitors:**
- **Klook / Viator / GetYourGuide** — global activity marketplaces. Falls short: marketplace listing-fee model, no vetting, no relationship, commodity pricing, generic copy.
- **Booking.com Experiences** — ditto.
- **Audley Travel / Enchanting Travels / Trailfinders** — high-touch agencies based in UK/US/AU. Falls short: expensive, distant, slower to respond, generic Vietnam knowledge.
- **Intrepid Travel / G Adventures** — group tour brands. Falls short: fixed itineraries, fixed dates, group-tour vibe (not for couples/honeymooners/private trips).

**Indirect competitors:**
- **DIY planning** (Reddit + TripAdvisor + booking each operator yourself) — the customer becomes the agency. Falls short: hours of research, no accountability, language barrier when issues arise on the ground.
- **Local touts on arrival in Hanoi** — book it once you land. Falls short: peak-season availability gone, no way to compare in advance, no recourse if it doesn't deliver.

---

## Differentiation

**Key differentiators:**
1. **We've personally been on every trip we sell.** Not just "we work with curated partners" — actually slept on the boat, walked the trail, eaten the meals.
2. **Hanoi-based, Vietnamese team.** Not a UK reseller. We live in the country we send you to. Direct line, local hours, real names.
3. **Honest pricing.** All-inclusive, no hidden fees, and we'll tell you when a cheaper option fits you better.
4. **We turn things down.** Not every operator on the market makes our site. The implicit promise: if it's listed here, it passed.
5. **Real reviews from real platforms.** TripAdvisor + Google reviews surfaced on home, not anonymous testimonials.

**How we do it differently:** Curated shortlist > exhaustive marketplace. Personal verification > algorithmic listing. Hanoi-first > offshore call center. "Send a friend" mental test on every product.

**Why that's better:** Replaces hours of comparison work with one trustworthy source. Replaces marketplace sterility with a real conversation. Replaces "trust me bro" claims with verifiable proof (named platform reviews, real Hanoi address, founder origin story).

**Why customers choose us:** They were exhausted comparing options elsewhere and want one source they can trust without re-verifying everything. The site reads like a recommendation from a friend who lives there, not a sales pitch.

---

## Objections

| Objection | Response |
|---|---|
| "How do I know your reviews are real?" | Every testimonial links to its source platform (TripAdvisor, Google). External-platform-only — no anonymous "Sarah K." quotes. |
| "Why aren't you the cheapest?" | We won't be. We curate. We'll tell you when a cheaper option actually fits you better. |
| "I've never heard of you — why not book Audley/Klook?" | Audley is good but expensive and UK-based. Klook lists anything for a commission. We're a small team in Hanoi who've personally taken every itinerary on the site. |
| "Will the email actually get answered?" | Email, WhatsApp, or Zalo. Hanoi hours, Mon–Sat. Most replies inside 2 hours during those hours, first thing in the morning otherwise. Real names, not a chatbot. |
| "Do I have to pay upfront?" | Inquiries: no payment, no commitment. Future direct booking: 25% deposit only — see direct-booking page for cancellation terms. |

**Anti-persona:** Bargain hunters whose primary criterion is "cheapest." They're better served by Klook/Viator. Also: travelers wanting fixed-departure group tours of 30+ — that's Intrepid/G Adventures' game.

---

## Switching Dynamics (JTBD Four Forces)

**Push (away from current solution):**
- Spent hours on Klook/Viator and felt no closer to a confident decision
- Compared 30+ Hanoi agency sites that all look the same
- Got a quote from a UK agency that was 2× what locals charge
- Started planning, hit decision fatigue, abandoned for weeks

**Pull (toward us):**
- Concrete USPs ("we've been on every trip we sell", honest pricing, Hanoi-based) — specific claims, not slogans
- Real platform-linked reviews (TripAdvisor + Google) instead of anonymous quotes
- "No payment required" inquiry — low-cost first step
- The site reads like a person, not a marketplace

**Habit (keeps them where they are):**
- Defaulting to Booking.com / Klook because that's where they always start
- "I'll just figure it out when I land" inertia
- Trust in big-brand UK/AU agencies even though they're expensive

**Anxiety (about switching to us):**
- "I've never heard of this brand — is it real?"
- "Will the email actually get answered?"
- "Will the price be what they said it would be?"
- "Are they actually in Vietnam, or just claiming to be?"

The site's job is to make the answer to each of those questions visibly obvious within the first scroll — through design, named reviews, the verifiable Hanoi address, and the response promise. Not by mentioning the questions back at the visitor.

---

## Customer Language

**How they describe the problem:** *(verbatim from real reviews — pull from Google + TripAdvisor as more accumulate)*
- "Didn't know which boat to pick"
- "Other agencies wanted twice as much"
- "Wanted a private tour, not a big group"
- "Needed someone who actually knew the area"

**How they describe us:** *(verbatim from current external reviews on the homepage)*
- "Most pleasant experience" (— TripAdvisor)
- "Knew exactly the kind of experience we wanted" (— Google)
- "Lovely, and warm" (— Google)
- "Very friendly, welcoming, and helpful" (— Google)
- "Price was very reasonable" (— Google)
- "I 100% recommend GetGo travel" *(legacy brand name in old review — Google)*

**Words to use:**
- "travelers" / "guests" (never "tourists" / "customers")
- "Ha Long Bay" (two words, capitalized — never "Halong")
- "vetted" / "personally inspected" / "we've been on"
- "honest pricing" / "all-inclusive" / "no hidden fees"
- "our team in Hanoi" / "Hanoi's Old Quarter"
- "small team" / "real person"

**Words to avoid:**
- "tourists" / "customers" (transactional, distant)
- "Halong" / "Ha long" (wrong)
- "best price guarantee" / "cheapest" (cheap-tour-site tells)
- "24/7 support" (SaaS boilerplate, can't honor it)
- "the founders will reply" — see `project_team_framing.md`; hiring is imminent
- "Lantern Route" used as a possessive in places where the brand may rotate — see `project_h1_lantern_coupling.md`

**Glossary:**
| Term | Meaning |
|---|---|
| Lantern Route | Current customer-facing brand (rebrand from GetGo Travel still in progress) |
| Ha Long Bay | UNESCO seascape; primary cruise product category |
| Junk boat | Traditional cruise vessel design (term widely used in Vietnam tourism) |
| Cabin class | Tier of accommodation on overnight cruises |
| Operator | The company actually running the cruise/tour (Lantern Route doesn't operate; we curate) |

---

## Brand Voice

**Tone:** Friendly, authentic, expert. Conversational but professional. Genuinely enthusiastic, grounded in specifics, never salesy.

**Style:** Second person, present tense, active voice. Short sentences. Concrete details over abstract claims ("we slept in the cabin" beats "we know the experience"). Admits weaknesses (Pratfall) — "we won't be the cheapest", "we'll tell you when something isn't worth it".

**Personality (5 adjectives):** Friendly · Honest · Curious · Local · Curated *(intentionally not: luxurious, exclusive, premium, cutting-edge — those are competitor lanes)*

**Don't:**
- Lean on "scam" / "fear of scams" / "anti-scam" framing in copy. Travelers' worry is real research insight, but naming it foregrounds the worry. Lead with what we *are* (curated, on-the-ground, transparent), not with what we *aren't*. See `feedback_no_scam_framing.md`.
- Promise the founders specifically will reply (hiring is imminent — see `project_team_framing.md`).

**Anti-AI-slop tells to reject** (per DESIGN.md):
- Gradient text, glassmorphism
- Hero metrics grids as the first thing seen
- Identical card grids
- Bouncy easing on every element
- Generic "Discover Vietnam, your way" filler

---

## Proof Points

**Metrics** *(populated 2026-04-15 on Sanity siteSettings):*
- 3+ years in business (founded 2023)
- 5,000+ travelers helped
- 35+ cruises personally vetted
- 5.0 average rating (Google + TripAdvisor)
- 8 verified external reviews on homepage (will grow)

**Customers / logos:** B2C — individual travelers. No enterprise logos to display. Could surface "as featured in" press once available.

**Testimonials** *(real, on homepage today):*
> "Of all the contacts we had with people from the city of Hanoi, this was the most pleasant experience! The young lady made the best efforts and booked us the best excursions and at the best prices, which other larger agencies wanted to charge much more for." — *TripAdvisor*

> "I 100% recommend GetGo travel!!! They are so lovely, and warm. Knew exactly the kind of experience we wanted and we had such a wonderful time on the Cao Bang motorbike tour. Plenty of other activities to do with them too." — *Google*

> "Highly recommend the Get-go travel agency. Miss Trang was very friendly, welcoming, and helpful to our needs. Our tour was private and the price was very reasonable." — *Google*

**Value themes:**
| Theme | Proof |
|---|---|
| We've actually been there | "We've been on every trip we sell" USP; About page founder vetting story |
| Honest pricing | "Honest pricing" USP; all-inclusive promise on detail pages |
| Curated, not marketplace | "Nothing goes on this site unvetted" USP; turn-things-down stance |
| Real people in Hanoi | "Answers on your channel" USP; Hanoi address in JSON-LD; small-team origin story |
| Verified by real platforms | TripAdvisor + Google review badges next to each testimonial; AggregateRating in SERPs |

---

## Goals

**Business goal:** Grow inquiry-driven bookings from international travelers researching Vietnam. Eventually transition to direct-booking with deposit (per `project_direct_bookings.md`) — but that's a future state.

**Primary conversion action:** *(ranked by intent)*
1. **Inquiry submitted** via contact form / WhatsApp / Zalo (highest intent — leads to a real conversation and most bookings)
2. **Shortlist saved + email captured** (medium intent — opens the nurture sequence; per `project_resend_domain.md`)
3. **Cruise/tour detail page view** (research-phase signal — feeds remarketing once that's set up)

**Secondary:**
- Newsletter / blog subscription for content marketing once content cadence is up
- Social follows (Instagram, Facebook) for soft brand build

**Current metrics:** **CONFIRM** — would be useful to fill in:
- Monthly unique visitors (currently)
- Inquiry conversion rate (visitor → contact form submit)
- Inquiry → booking close rate
- Average booking value
- Top traffic sources / landing pages

---

## Open / CONFIRM items for next iteration

- [ ] Margin model — markup % over wholesale, fee-per-booking, both?
- [ ] Confirm anti-persona segments (any specific traveler types we've decided we don't want?)
- [ ] Are Cambodia trips a primary product or a secondary (i18n strings show Vietnam & Cambodia tours)?
- [ ] Press / "as featured in" — anything to surface yet?
- [ ] Current monthly traffic + funnel metrics — useful for grounding future CRO bets
- [ ] Decision: rename "GetGo" → "Lantern Route" in About page i18n + remaining hardcoded references (separate PR / pass)
