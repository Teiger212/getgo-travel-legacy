# Design Context

## Users
International travelers (Western, Asian) researching and booking Vietnam travel experiences — from Ha Long Bay cruises to guided tours and multi-destination packages. They arrive via search engines, typically on mobile, in a dreaming/research phase. The job to be done: confidently choose the right Vietnam travel experience without fear of scams or quality mismatch. Decision cycle spans 14-60 days across multiple sessions.

## Brand Personality
**Friendly, Authentic, Expert** — an approachable local guide who has sailed every vessel they recommend. Not a faceless booking engine, not a luxury concierge — a knowledgeable friend in Vietnam.

- **Voice**: Conversational but professional. Second person, present tense, active voice.
- **Tone**: Genuinely enthusiastic, grounded in specifics, never salesy.
- **CTAs**: Low-pressure. "Find your cruise", "Compare options", "Talk to our team."
- **Language**: Use "travelers/guests" not "tourists/customers." "Ha Long" not "Halong."

## Aesthetic Direction
**Editorial + Organic** — magazine-quality photography with natural textures, generous whitespace, and storytelling-first design. Inspired by Intrepid Travel / G Adventures: adventure travel with warm editorial photography and accessible luxury.

**Anti-references** (what we must NOT look like):
- Cheap Vietnamese tour sites: cluttered, blinking text, fake urgency, manipulated photos
- Generic Booking.com: too corporate, too data-heavy, no soul
- Over-designed agency sites: parallax overload, excessive animation, style over substance

**Theme**: Light mode only at launch. Photography-heavy content loses aspirational quality on dark backgrounds.

## Design Principles
1. **Trust through transparency** — Show real photos, honest descriptions (including limitations), transparent all-inclusive pricing. Let proof do the talking — never lean on "avoid scams" or "scam-free" framing.
2. **Let the destination sell itself** — Ha Long Bay is stunning. Get out of the way. Generous whitespace, full-bleed imagery, minimal UI chrome over photography.
3. **Mobile-first, always** — 60% of traffic is mobile. Sticky CTAs, sheet-based interactions, 44px touch targets, tap-to-call.
4. **Content over chrome** — Every UI element must serve the content. No decoration for decoration's sake. No cards-in-cards, no gratuitous gradients.
5. **Accessible by default** — WCAG 2.1 AA. Sufficient contrast on image overlays, keyboard navigation, `prefers-reduced-motion` fallbacks for all animations.

## Motion & Interaction
**Warm & organic** — gentle easing, natural-feeling transitions, slight bounce on reveals. Handcrafted feel, not mechanical. Like the watercolor hero — organic, not corporate.

- Scroll reveals: Framer Motion FadeIn/StaggerChildren with soft easing
- Hover states: subtle scale/shadow shifts, not dramatic transforms
- Page transitions: quick fades, no heavy slide-ins
- Always respect `prefers-reduced-motion` — show content immediately, no animation

## Anti-AI-Slop Checklist
When reviewing or generating design, reject these tells of AI-generated work:
- Gradient text or glowing accents
- Glassmorphism / frosted glass cards
- Hero metrics grids (4 numbers in a row as the first thing you see)
- Identical card grids with no visual variation
- Generic system fonts where the brand font should be
- Dark mode with neon accents
- Decorative elements that serve no content purpose
- Bounce/elastic easing on every element

**The test:** If you showed this to someone and said "AI made this," would they believe you immediately? If yes, fix it.

## Color Palette (open to revision)
Palette tokens work but are open to adjustment during polish phases — not locked in.

- Primary: Emerald Bay `oklch(0.465 0.1 175)` / `#0F766E` — buttons, links, nav accents
- Accent: Golden Hour `oklch(0.68 0.16 65)` / `#D97706` — star ratings, warm CTAs
- Dark: Midnight Karst `oklch(0.34 0.06 176)` / `#134E4A` — footer, dark backgrounds
- Light: Jade Mist `oklch(0.88 0.1 170)` / `#99F6E4` — tags, highlights
- Warm: Warm Sand `oklch(0.95 0.04 85)` / `#FEF3C7` — testimonial sections
- Hero: Parchment `#f5f0e8` — hero background (not yet tokenized)

## Typography
**Plus Jakarta Sans** (400, 500, 600, 700, 800) via `next/font/google` — body text, UI elements, navigation. **Lora** serif (400, 500, 600, 700) — hero headlines and editorial emphasis. The pairing gives editorial warmth (serif headlines) with clean readability (sans-serif body). CJK fallback via `:lang()` selectors (system fonts, no bandwidth overhead).
