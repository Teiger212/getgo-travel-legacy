# GetGo Travel

Ha Long Bay cruise travel agency website. Next.js + shadcn/ui + Remotion + Sanity.io + Zoho CRM.

## Design Context

### Users
International travelers (Western, Asian) researching and booking Ha Long Bay cruise experiences. They arrive via search engines, typically on mobile, in a dreaming/research phase. The job to be done: confidently choose the right cruise without fear of scams or quality mismatch. Decision cycle spans 14-60 days across multiple sessions.

### Brand Personality
**Friendly, Authentic, Expert** — an approachable local guide who has sailed every vessel they recommend. Not a faceless booking engine, not a luxury concierge — a knowledgeable friend in Vietnam.

- **Voice**: Conversational but professional. Second person, present tense, active voice.
- **Tone**: Genuinely enthusiastic, grounded in specifics, never salesy.
- **CTAs**: Low-pressure. "Find your cruise", "Compare options", "Talk to our team."
- **Language**: Use "travelers/guests" not "tourists/customers." "Ha Long" not "Halong."

### Aesthetic Direction
**Editorial + Organic** — magazine-quality photography with natural textures, generous whitespace, and storytelling-first design. Inspired by Intrepid Travel / G Adventures: adventure travel with warm editorial photography and accessible luxury.

**Anti-references** (what we must NOT look like):
- Cheap Vietnamese tour sites: cluttered, blinking text, fake urgency, manipulated photos
- Generic Booking.com: too corporate, too data-heavy, no soul
- Over-designed agency sites: parallax overload, excessive animation, style over substance

**Theme**: Light mode only at launch. Photography-heavy content loses aspirational quality on dark backgrounds.

### Design Principles
1. **Trust through transparency** — Show real photos, honest descriptions (including limitations), transparent all-inclusive pricing. Scam anxiety is the #1 barrier.
2. **Let the destination sell itself** — Ha Long Bay is stunning. Get out of the way. Generous whitespace, full-bleed imagery, minimal UI chrome over photography.
3. **Mobile-first, always** — 60% of traffic is mobile. Sticky CTAs, sheet-based interactions, 44px touch targets, tap-to-call.
4. **Content over chrome** — Every UI element must serve the content. No decoration for decoration's sake. No cards-in-cards, no gratuitous gradients.
5. **Accessible by default** — WCAG 2.1 AA. Sufficient contrast on image overlays, keyboard navigation, `prefers-reduced-motion` fallbacks for all animations.

### Color Palette (subject to revision)
- Primary: Emerald Bay `#0F766E` — buttons, links, nav accents
- Accent: Golden Hour `#D97706` — star ratings, warm CTAs
- Dark: Midnight Karst `#134E4A` — footer, dark backgrounds
- Light: Jade Mist `#99F6E4` — tags, highlights
- Warm: Warm Sand `#FEF3C7` — testimonial sections

### Typography
Plus Jakarta Sans (400, 500, 600, 700, 800) via `next/font/google`. Single family for both headings and body, differentiated by weight and size.
