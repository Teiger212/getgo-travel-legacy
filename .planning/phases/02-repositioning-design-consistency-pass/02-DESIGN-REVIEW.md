# Phase 2: Design Review — 8-Agent Codebase Audit Synthesis

**Date:** 2026-03-23
**Agents:** Brand Guardian, UI Designer, UX Architect, UX Researcher, Visual Storyteller, Whimsy Injector, Image Prompt Engineer, Inclusive Visuals Specialist

---

## P0 — Fix in Phase 2 (Critical)

### Repositioning
1. **JSON-LD describes Ha Long Bay cruise agency** — `structured-data.ts:28,58` → Update to Vietnam travel agency framing
2. **PWA manifest locks "Ha Long Bay Cruises"** — `manifest.ts:5,8` → Broaden
3. **Homepage SEO title/description cruise-only** — `messages/en.json:205-206` (all 5 locales)
4. **Location inconsistency — Hanoi vs Ha Long** — about metadata says "Based in Ha Long", contact says "live in Ha Long", but address/footer/structured-data all say Hanoi. Standardize on Hanoi with Ha Long Bay as operational expertise area. Files: `en.json:166,179,210`, `page.tsx:126`, `about/page.tsx:80`
5. **Remove Mekong Delta reference** — `en.json:210` about description references a destination we don't sell yet (trust violation)

### UI System
6. **Raw `teal-*` classes bypass design tokens** — `explore/page.tsx` (6 instances), `cruise-filters.tsx` (2), `map-detail-view.tsx` (3) → Replace with `emerald-bay`/`primary`
7. **Explore page builds bespoke link-buttons** — `explore/page.tsx:175-187` bypasses `Button` component entirely → Use `<Button asChild>`
8. **Sticky sidebar overlaps header** — `cruises/[slug]/page.tsx:348` has `sticky top-8` (32px) but header is 64px → Change to `sticky top-20`
9. **`usePathname` from `next/navigation`** — `header.tsx:4`, `mobile-nav.tsx:3` violate i18n convention → Use `@/i18n/navigation`

### CJK/i18n
10. **No CJK font stack** — `layout.tsx:10`, `globals.css:84` — zh/ko/ja rely entirely on OS fallback → Add Noto Sans CJK to fallback
11. **"Tieng Viet" missing diacritics** — `en.json:283`, `ko.json:284` → Change to "Tiếng Việt"

---

## P1 — Fix in Phase 2 (Important)

### Brand & Copy
12. **Hero subheadline too long** (38 words) — cut to ~15 words for mobile scanning: "Cruises, tours and experiences across Vietnam — handpicked by locals."
13. **Hero headline may still be Ha Long Bay-only** — verify Sanity `siteSettings.heroHeadline` and fallback
14. **Blog description/CTA Ha Long Bay-only** — `en.json:152,159,161` → Broaden
15. **"Book Now" unused translation key** — `en.json:8` contradicts low-pressure voice → Remove
16. **Header CTA says "Contact"** — should be low-pressure "Talk to Us" per DESIGN.md
17. **Testimonials description borderline** — if all testimonials are Ha Long Bay trips, don't claim "explored Vietnam"
18. **`common.viewDetails` is generic** — "View Details" is Booking.com language → Use "See this cruise" / "Explore this tour"

### Color & Token Consistency
19. **Stars use `amber-500` not `golden-hour`** — 5 files → Replace
20. **Stats section `bg-neutral-900` not `bg-midnight-karst`** — `page.tsx:402` → Flag for visual QA
21. **Testimonial cards `bg-amber-50/50` not `bg-warm-sand`** — Multiple files
22. **`jade-mist` token defined but unused/unverified** — Audit all tags/badges
23. **Inline `style={{}}` in cruise-filters** — Lines 66, 230 → Replace with Tailwind utilities

### Typography
24. **No font weight/size scale documented** — H1: 800, H2: 700, H3: 600, Body: 400, Labels: 500
25. **Explore H2s undersized** — `text-2xl sm:text-3xl` vs standard `text-3xl sm:text-4xl`
26. **About story H2 missing responsive step** — `about/page.tsx:172` no `sm:text-4xl`
27. **`leading-tight` on hero H1 causes CJK line collision** — Change to `leading-snug`

### Spacing & Layout
28. **No tablet breakpoint (768px)** — 4-column grids jump sm→lg with no md bridge
29. **Filter bar double padding** — `cruise-filters.tsx:139`, `tour-grid.tsx:157` re-apply px inside container
30. **`StaggerGrid` default uses `md:` not `sm:`** — `stagger-grid.tsx:27` → Fix for mobile-first
31. **No `viewport-fit=cover`** — Missing safe-area support for iOS notch devices
32. **Mobile sheet rounding inconsistent** — `rounded-t-xl` (tours) vs `rounded-t-2xl` (cruises)
33. **Tour filter sheet missing apply button** — No "Show X tours" close button like cruise filters have

### Motion & Interaction
34. **No `prefers-reduced-motion` in FadeIn/StaggerChildren** — DESIGN.md requires this
35. **Card hover shadow duration mismatch** — `product-card.tsx:40` no duration vs `:46` duration-300
36. **No button press feedback** — Add `active:scale-[0.98]` to base button
37. **Card hover standard needed** — `hover:-translate-y-0.5 hover:shadow-md duration-300` wrapped in motion-safe

### Image Pipeline
38. **`urlFor()` has no enforced defaults** — Quality/format drift across 5+ call sites
39. **Homepage cards aspect-[4/3] vs ProductCard aspect-[16/10]** — Same products, different crops
40. **Gallery lightbox missing LQIP** — `image-gallery.tsx:159-167` blank flash on largest image
41. **5 call sites missing `.auto("format")`** — Sanity CDN serves original format (JPEG)
42. **Hero alt text hardcoded English-only** — `page.tsx:222` → Use translation key

### CJK-Specific
43. **`text-xs uppercase tracking-wide` on filter labels** — Degrades CJK readability
44. **`tours.day = "第"` missing `天` suffix** — `zh.json:73` incomplete grammar
45. **`allRightsReserved` untranslated in ko/ja** — `ko.json:37`, `ja.json:37`
46. **No `word-break: keep-all` for Korean** — Causes mid-syllable breaks

---

## P2 — Note for Future Phases (Out of Phase 2 Scope)

### Conversion Path (v2 work)
- Contact form has no submit handler — leads to dead end (BOOK-02 in v2)
- No WhatsApp deep link on contact page (BOOK-04 in v2)
- Product pages don't pre-fill contact form context
- No sticky mobile CTA on detail pages
- No testimonials on detail pages (only homepage)
- VNAT license placeholder "XX-XXXX" — fill or remove
- Privacy/Terms links are dead `<span>` elements

### Content (content team)
- Hero image may still be Ha Long Bay only — visual repositioning needs content update
- Testimonials content may all be Ha Long Bay — verify before broadening framing
- Photography content standards should go in DESIGN.md
- Team photos are placeholder circles — need real photos
- "Hill tribe" → "ethnic minority" terminology in en.json:240
- "War history" → "historical sites" in en.json:261

### Architecture Debt
- Remove `@custom-variant dark` and all `dark:` variants
- Dead `_itemVariants` in StaggerChildren
- Double FadeIn nesting in cruise detail itinerary section
- RegionCards visible on desktop below map (needs `lg:hidden`)
- No spacing scale CSS tokens (raw Tailwind everywhere)

---

## Logo Placeholder Consensus

All agents agree: **do NOT use a colored rectangle**. Use a wordmark/monogram approach:
- "GetGo Travel" rendered in Plus Jakarta Sans Bold as PNG via SVG→sharp conversion
- Or "GT" monogram in emerald-bay on transparent background
- White variant for transparent header state
- Add `object-contain` to Image className
- Include cross-fade transition on scroll state change

---

*Synthesized from 8 parallel agent audits, ~450 tool calls, ~550K tokens of analysis*
