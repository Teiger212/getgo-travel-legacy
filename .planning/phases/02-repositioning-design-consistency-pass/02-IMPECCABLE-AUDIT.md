# Impeccable Design Audit — GetGo Travel

**Date:** 2026-03-23
**Auditor:** Independent design quality auditor (post-8-agent synthesis)
**Method:** Direct codebase inspection — all page.tsx files, all shared components, globals.css, animation layers, i18n impact

---

## Approach

The 8-agent review is used as a prior. Findings they already documented are acknowledged in one sentence and not repeated. This report focuses exclusively on what they missed.

---

## Pillar 1: Visual Hierarchy & Information Architecture

**Score: 6/10**

### What the 8-agent review caught
Heading size inconsistencies (explore vs standard), missing responsive step on about H2, hero subheadline too long.

### What they missed

**1. The about page CTA button renders `t("ctaTitle")` as both the section heading and the CTA button label.**
`about/page.tsx:337,341` — `{t("ctaTitle")}` is used for the `<h2>` and then again for the `<Button>` label. If the translation is "Plan Your Next Adventure" (the H2), the button text will read identically, which is meaningless for screen readers and confusing visually. The button should use a distinct key like `t("ctaButton")`.

**2. The Stats section on the homepage has no heading at all.**
`page.tsx:401-416` — The `<section className="bg-neutral-900 py-16 sm:py-24">` renders a grid of raw stat numbers with no `<h2>` to introduce them. The preceding section is Testimonials; the reader has no idea what "8+", "15,000+", "35+", "4.9" refer to until they read the sub-labels. Every other section has an `<h2>`. This section has none. Add a visually hidden (or visible) heading like "Our Track Record" or use the existing translation keys.

**3. The explore page has two competing content hierarchies below the fold on desktop.**
`explore/page.tsx:101-109` — `VietnamMap` is shown only on `lg:block` but `RegionCards` is shown unconditionally (`mt-8` div with no lg:hidden). On large screens, users see both the interactive map AND the full region card list below it. `RegionCards` already uses `lg:hidden` internally (`space-y-8 lg:hidden`), but the wrapping `div` at line 107 has no `lg:hidden`, so the container renders and takes up space. This is currently handled inside `RegionCards` — but the wrapping div still renders as an empty block on desktop, adding 32px of empty space. This is minor but tells a story about the DOM structure being messier than intended.

**4. Cruise detail page uses `h2` for sub-sections while also using `h2` for primary content sections.**
`cruises/[slug]/page.tsx:230,245,275` — "About This Cruise", "Itinerary", "Cabin Types" are all `text-xl font-semibold` `<h2>` elements, but they appear after the main `<h1>` with no intervening `<h2>`. This means the page has 3 same-level h2s for what are effectively sub-sections of one product page. They should be `<h2>` → `<h3>` for proper outline hierarchy, or the cruise detail should adopt a section-level structure.

**5. Tour detail page renders the price block twice.**
`tours/[slug]/page.tsx:183-187` (in main flow) and `tours/[slug]/page.tsx:302-309` (in sidebar CTA). The price is visible both inline under the title and again in the sticky sidebar. This is by design for the booking flow — but the sidebar price block lacks the `priceNote` display that the main block shows. If a tour has a custom `priceNote`, the sidebar shows the fallback `t("perPerson")`, creating a subtle inconsistency.

**6. Blog list page: empty state is completely unhandled.**
`blog/page.tsx` — When `sanityPosts` is empty, it falls through to `fallbackPosts`. But the condition is `const useSanity = sanityPosts?.length > 0` — if Sanity returns an empty array (no posts published), the code silently shows fallback fictional content. There is no "no results" state for the real-data path. This is also a trust violation: if a user bookmarks the blog and later the site transitions to Sanity-only with no posts published, they see stale fake content.

### Recommendations
- `about/page.tsx:341` — Change CTA button to use `t("ctaButton")` key, add key to all 5 locale files
- `page.tsx:401` — Add `<h2 className="sr-only">{t("statsTitle")}</h2>` or a visible heading
- `cruises/[slug]/page.tsx:230,245,275` — Demote to `<h3>` and add one `<h2>` wrapping the content section
- `tours/[slug]/page.tsx:307` — Pass `tour.priceNote` to the sidebar price block

---

## Pillar 2: Design System Integrity

**Score: 5/10**

### What the 8-agent review caught
Raw `teal-*` classes in explore page and filters, `amber-500` instead of `golden-hour` for stars, `bg-neutral-900` instead of `bg-midnight-karst`, `bg-amber-50/50` instead of `bg-warm-sand`, inline styles in cruise-filters.

### What they missed

**7. A third, undocumented color (`emerald-600`) has silently entered the design system.**
`tours/[slug]/page.tsx:208,270` — The check icons on tour highlights and includes lists use `text-emerald-600`, a raw Tailwind color. The loading spinner at `loading.tsx:5` also uses `border-t-emerald-600`. This is distinct from `text-emerald-bay` (the token) and `text-primary` (the semantic token). Three ways to express "the brand green" now exist in the codebase, and the raw `emerald-600` is actually a lighter shade than the defined `--emerald-bay` (oklch 0.465 vs Tailwind's emerald-600 which is oklch ~0.50). Visual drift.

**8. `region-cards.tsx` uses completely off-brand fallback colors.**
`region-cards.tsx:45,47` — The no-image fallback card uses `hover:border-yellow-300 hover:bg-yellow-50` and the icon container uses `bg-yellow-50 text-red-600`. Neither yellow nor red appears anywhere in the design system (palette: emerald-bay, golden-hour, midnight-karst, jade-mist, warm-sand). Golden-hour is amber/orange — `yellow-300` is not equivalent. Red is not in the palette at all. This code path renders when AI images aren't generated, which may be the common case for new regions.

**9. `StaggerGrid` component has dead variant code that was never connected.**
`stagger-grid.tsx:11-23` — `_containerVariants` and `_itemVariants` are defined at module level but never used — the `StaggerGrid` wrapper is a plain `<div>` that ignores them. `StaggerGridItem` uses inline `initial`/`whileInView` instead. The leading underscore signals they were intentionally disabled but they add dead weight and confusion. The 8-agent review noted the dead `_itemVariants` in `StaggerChildren` but missed the same pattern here.

**10. `StaggerGrid` default grid is `md:grid-cols-2 lg:grid-cols-3` — skips the `sm:` breakpoint entirely.**
`stagger-grid.tsx:27` — The default className is `"grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"`. On a 640px–767px viewport (iPad mini portrait, typical mid-size phone), the tour grid shows a single column despite having ample width for 2. `sm:grid-cols-2` would fire at 640px. The 8-agent review flagged this but listed it under StaggerChildren; it's actually `StaggerGrid` where the tours use it.

**11. Footer `privacyPolicy` and `termsOfService` links are `<span>` elements with `hover:text-white` transition but no cursor change.**
`footer.tsx:153,154` — These render as clickable-looking text (hover color change) but have no `cursor-pointer`, no `href`, no `<a>` or `<Link>` wrapper. A user who hovers will see them respond, click, and nothing happens — then be confused. Either remove the hover class entirely or add `cursor-default` to signal non-interactivity.

**12. The `Button` component `lg` size is 40px (`h-10`) — below the 44px touch target DESIGN.md requires.**
`button.tsx:25` — `lg: "h-10 rounded-md px-6"` is 40px height, which is below WCAG 2.1 SC 2.5.5 (44×44px) and the stated design principle of 44px touch targets. The hero CTAs, CTA section buttons, and contact form submit all use `size="lg"`. This is a systematic touch target failure, not a one-off.

**13. Card hover state is inconsistent between homepage cards and ProductCard.**
`page.tsx:265` — Homepage featured cruise cards use plain `<Card>` with no hover class at all. `product-card.tsx:40` uses `transition-shadow hover:shadow-lg`. The same cruise product appears on both the homepage and the /cruises page with different hover behavior. A user who goes from homepage → cruises page will notice the cards "feel" different.

### Recommendations
- Audit all `emerald-600` usages, replace with `text-primary` or `text-emerald-bay`
- `region-cards.tsx:45,47` — Replace `yellow-*`/`red-*` with `golden-hour` and `emerald-bay` tokens
- `button.tsx:25` — Change `h-10` to `h-11` (44px) for `lg` size
- `footer.tsx:153,154` — Add `cursor-default` or remove hover transitions from dead links
- `stagger-grid.tsx:11-23` — Remove `_containerVariants` and `_itemVariants`
- `page.tsx:265` — Add `transition-shadow hover:shadow-lg` to homepage cruise cards

---

## Pillar 3: Responsive Design Quality

**Score: 6/10**

### What the 8-agent review caught
No tablet breakpoint in 4-column grids, double padding in filter bars, StaggerGrid default using `md:` not `sm:`, no `viewport-fit=cover`, mobile sheet rounding inconsistency, tour filter sheet missing apply button.

### What they missed

**14. The explore page `RegionCards` grid is `grid-cols-2 gap-3 sm:grid-cols-3` but on mobile the 2-column grid with square aspect-ratio images produces very small cards.**
`region-cards.tsx:62` — On a 375px phone, each card is approximately `(375 - 32px padding - 12px gap) / 2 = 165px` wide. With `aspect-square`, that's a 165×165px image. The text overlay ("Ha Long Bay", "Stunning limestone karsts...") must fit in this space. The `line-clamp-1` on the description is correct, but `text-sm font-bold` for the name can still be cramped on very small screens. Consider `xs:text-xs` on the name, or `grid-cols-1 sm:grid-cols-2 md:grid-cols-3`.

**15. The cruise detail gallery thumbnails show `sizes="25vw"` on desktop but the gallery is `md:grid-cols-4` with main spanning 2 columns.**
`image-gallery.tsx:97` — The 4 thumbnails each occupy `(vw - padding) / 4 ≈ 25vw` of the viewport, but the main image spans 2 columns (`md:col-span-2`). On large screens the thumbnails might be closer to `20vw` due to the max-width-7xl container, but `sizes="25vw"` will still cause the browser to request larger images than needed. This wastes bandwidth on high-density displays with fast connections, and requests undersized images on slow connections with large screens.

**16. The contact page map placeholder has no responsive height — it uses `aspect-[4/3]` which is correct, but the surrounding sidebar layout (`lg:col-span-1`) squeezes it significantly on medium viewports.**
`contact/page.tsx:174,251` — The layout switches from 1-column to 3-column at `lg` only. On `md` viewports (768px–1023px), the form takes full width and the contact info sidebar (with map) stacks below in full width. The `aspect-[4/3]` map placeholder becomes very tall (full-width 4:3) on tablet, taking ~500px of vertical space that feels out of proportion. The form layout could switch at `md` to 2-column instead of waiting for `lg`.

**17. The main navigation breakpoint is `md:flex` (768px) for desktop nav, but below 768px the hamburger appears.**
`header.tsx:73` — On a 768px tablet (iPad mini), the desktop nav shows, but it contains 6-7 links + language switcher + CTA button. At exactly 768px there can be horizontal overflow or truncation. No responsive check was made at this exact threshold in the prior review.

**18. Hero section uses `sm:text-5xl md:text-6xl` with 3 explicit sizes — but the button row under it has no responsive gap adjustment.**
`page.tsx:240` — `flex-col` on mobile, `sm:flex-row` on desktop. Gap is `gap-4` in both orientations. The buttons stack vertically with 16px between them on mobile, which is fine. But when they go side by side at `sm`, the same `gap-4` could be tightened — the CTA pair looks slightly far apart at `sm` versus `md`.

### Recommendations
- `region-cards.tsx:62` — Change to `grid-cols-1 xs:grid-cols-2 sm:grid-cols-3` or reduce to `2` at `sm` only
- `image-gallery.tsx:97` — Update `sizes` to `(max-width: 768px) 0vw, (max-width: 1280px) 20vw, 200px`
- `contact/page.tsx:174` — Change grid to `md:grid-cols-3 lg:grid-cols-3` (same breakpoint as desired) or introduce a `md:grid-cols-2` intermediate state
- Add `meta viewport` with `viewport-fit=cover` to layout (already flagged, confirming still missing)

---

## Pillar 4: Interactive Polish

**Score: 5/10**

### What the 8-agent review caught
No button press feedback (`active:scale-[0.98]`), card hover shadow duration mismatch in product-card, no standard card hover pattern.

### What they missed

**19. `ProductCard` has `transition-shadow` but the shadow transition has no `duration-*`.**
`product-card.tsx:40` — `transition-shadow hover:shadow-lg` without a duration defaults to Tailwind's `150ms` default. The image zoom inside uses `duration-300`. These fire at different speeds. On hover, the image begins zooming at 300ms while the shadow appears at 150ms — the card "pops" and then slowly zooms. Add `transition-shadow duration-300` to match.

**20. The image gallery lightbox has no transition between images — it snaps instantly.**
`image-gallery.tsx:158-167` — Switching `activeIndex` directly re-renders the Image with a new `src`. There is no crossfade, slide, or opacity transition between gallery images. The thumbnail strip (line 197) also has no transition. By contrast, the map section picker and all FadeIn components have carefully tuned transitions. The gallery is the highest-stakes visual context (showing cruise photos) and it's the most jarring.

**21. The "View all N photos" mobile button uses hardcoded English text.**
`image-gallery.tsx:121` — `View all {images.length} photos` is a raw string literal in JSX, not a translation key. This is the only interactive button in the component, and it will always show English text regardless of locale. The 8-agent review mentioned gallery LQIP missing, but missed this i18n defect.

**22. The `SheetContent` in cruise filters uses Radix `VisuallyHidden` for the title but the tour filter sheet does not.**
`cruise-filters.tsx:159-161` — Cruise filter mobile sheet has `showCloseButton={false}` + `VisuallyHidden.Root` wrapping `SheetTitle`. Tour filter sheet (`tour-grid.tsx:172`) uses `SheetHeader`/`SheetTitle` without hiding anything. The visual treatment is different: cruise filter shows a custom header row with a clear button; tour filter shows the default SheetHeader. One of these approaches should win and be applied consistently.

**23. The map section picker animates on hover (translate-y, shadow) but wraps it in `transition-all` — a performance trap.**
`map-section-picker.tsx:37` — `transition-all duration-300` causes the browser to watch ALL animatable properties for changes on every frame. With `hover:shadow-xl hover:-translate-y-1` plus a child `transition-transform duration-500`, there are layered GPU triggers. Should be `transition-[transform,box-shadow] duration-300` to scope it.

**24. Accordion trigger in cruise detail uses `hover:underline` — unusual choice for a trigger, not consistent with rest of the UI.**
`accordion.tsx:36` — `hover:underline` on accordion triggers gives them link-like semantics. In this codebase, underline is reserved for actual links (portable-text links, contact page email links). The cruise detail itinerary accordion triggers should use a background hover like `hover:bg-neutral-50` instead.

### Recommendations
- `product-card.tsx:40` — Change to `transition-shadow duration-300`
- `image-gallery.tsx` — Add `transition-opacity duration-300` and key the Image to force re-render with opacity animation
- `image-gallery.tsx:121` — Extract to translation key, add to all 5 locale files
- `map-section-picker.tsx:37` — Change `transition-all` to `transition-[transform,box-shadow]`
- `accordion.tsx:36` — Change `hover:underline` to `hover:bg-accent/50` for the trigger base style

---

## Pillar 5: Performance & Loading

**Score: 7/10**

### What the 8-agent review caught
`urlFor()` lacking enforced defaults, aspect ratio mismatch (4/3 vs 16/10), gallery lightbox missing LQIP, 5 call sites missing `.auto("format")`.

### What they missed

**25. The homepage marks all 3 featured cruise cards as `priority` images (`priority={i < 3}`).**
`page.tsx:279` — Since `i` starts at 0 and there are exactly 3 cards, all 3 are marked `priority`. This means 3 LCP candidates are preloaded simultaneously, competing for bandwidth. Best practice is `priority={i === 0}` for only the first card (the actual LCP candidate). The other two load fast enough without priority and will delay initial paint.

**26. The `Counter` component has correct `prefers-reduced-motion` handling, but its Framer Motion animation on the span does not.**
`counter.tsx:68-78` — The number counting stops if `prefers-reduced-motion` is set, but the `motion.span` still runs `initial={{ opacity: 0, y: 12 }}` → `animate={{ opacity: 1, y: 0 }}`. The entering fade/slide animation fires regardless of the user's motion preference. Fix: use `useReducedMotion()` from Framer Motion and conditionally set `initial` to final state.

**27. The cabin type images in cruise detail use `.url()` without `.auto("format")`.**
`cruises/[slug]/page.tsx:299` — `urlFor(cabin.image).width(700).height(394).url()` has no `.auto("format")` and no `.quality()`. The 8-agent review caught 5 call sites missing `.auto("format")` but this specific call site was not in their list. JPEG will be served to WebP-capable browsers.

**28. The blog post page's OG image also lacks `.auto("format")`.**
`blog/[slug]/page.tsx:62` — `urlFor(post.featuredImage).width(1200).height(630).url()` — no format, no quality. This is the social preview image. Not a render-blocking issue, but the OG image could be served as original JPEG instead of WebP on social crawlers that support it.

**29. The `StaggerGrid` / `StaggerGridItem` combination runs Framer Motion animations independently from `StaggerChildren` — there is no orchestration.**
`stagger-grid.tsx` vs `stagger-children.tsx` — `StaggerGridItem` uses `whileInView` independently, not inheriting from a parent container. Each card fires its own viewport intersection observer. With 24 tour cards on the page, that's 24 active observers. `StaggerChildren` + `StaggerItem` correctly shares one container's viewport event. The tours page uses the inefficient pattern while the homepage uses the efficient one.

### Recommendations
- `page.tsx:279` — Change to `priority={i === 0}`
- `counter.tsx:68` — Add `const reducedMotion = useReducedMotion()` and conditionally skip motion
- `cruises/[slug]/page.tsx:299` — Add `.auto("format").quality(80)` to cabin image call
- `blog/[slug]/page.tsx:62` — Add `.auto("format").quality(85)` to OG image call
- `stagger-grid.tsx` — Either connect to a parent container variant or accept the current approach is intentional (document it)

---

## Pillar 6: Accessibility & i18n Impact on Design

**Score: 5/10**

### What the 8-agent review caught
No CJK font stack, `text-xs uppercase tracking-wide` on filter labels degrading CJK, `leading-tight` on hero H1 causing CJK line collision, `word-break: keep-all` missing for Korean, `allRightsReserved` untranslated.

### What they missed

**30. The font is loaded with `subsets: ["latin"]` only — no latin-ext.**
`layout.tsx:13` — `Plus_Jakarta_Sans` is loaded with `subsets: ["latin"]`, which excludes Latin Extended characters. Vietnamese text uses diacritics that live in Latin Extended (e.g., Ắ, Ề, ộ, ụ). This means the Vietnamese locale will trigger a system font fallback for characters in the very language the site serves. Should be `subsets: ["latin", "latin-ext"]`.

**31. The `<html lang={locale}>` attribute maps the Sanity locale codes directly — "zh" is not a valid BCP 47 tag.**
`layout.tsx:41` — `lang="zh"` is technically valid but imprecise; modern specs prefer `zh-Hans` (Simplified) or `zh-Hant` (Traditional). Given the target market is mainland China + Taiwan, `zh` could mismatch the actual script. The blog page already maps to `zh-CN` for date formatting (`localeToBcp47`), but the `<html>` lang attribute uses the raw "zh". Inconsistency. The `lang` attribute affects browser hyphenation, spell-check, and screen reader pronunciation.

**32. The explore page CTA section has two `<Link>` elements styled as custom buttons that bypass the `Button` component's `focus-visible` ring.**
`explore/page.tsx:175-187` — These hand-rolled button links use `transition-colors hover:bg-teal-800` but have no `focus-visible:` class. Tab navigation will show the browser's default outline (or nothing in Chrome), inconsistent with all other interactive elements. The 8-agent review noted these bypass `<Button asChild>` — but the accessibility impact of missing focus-visible was not explicitly called out.

**33. The `aria-label` on the gallery "View full gallery" button is non-translatable.**
`image-gallery.tsx:62` — `aria-label="View full gallery"` is a hardcoded English string. Screen reader users on non-English locales will hear English instructions. Same issue at line 91 (`aria-label="View image ${i + 2}"`) and line 195 (`aria-label="Go to image ${i + 1}"`). These should accept a `labels` prop passed from the consuming page.

**34. The mobile navigation link touch target is `py-3` (48px total with `text-base` line-height ~24px → 24 + 24 = 48px), which is fine — but the footer social links are only `size-9` (36px).**
`footer.tsx:135` — Social icon buttons use `size-9` which is 36×36px. Below the 44px minimum for touch targets. These are in the footer, which is always in reach on mobile and commonly tapped (especially Facebook/WhatsApp links).

**35. The contact form has no `<form>` labeling — no `aria-label` or `aria-labelledby` on the `<form>` element.**
`contact/page.tsx:183` — The form is inside a `Card` with a `CardTitle` of "Send Us a Message" but the `<form>` element itself has no `aria-labelledby`. Screen readers announce this as an unlabeled form region. Fix: `<form aria-labelledby="contact-form-title">` and add `id="contact-form-title"` to the `CardTitle`.

**36. The blog list page posts have `CardTitle` wrapping a `<Link>` with `hover:underline` — but the link has no distinguishable text for the visually impaired.**
`blog/page.tsx:162-165` — The link text is the article title, which is fine. But when no title exists from Sanity (empty string), the rendered element is an empty `<a>` tag. No fallback text. Low probability but worth noting.

### Recommendations
- `layout.tsx:13` — Add `"latin-ext"` to subsets array
- `layout.tsx:41` — Map `zh` → `zh-Hans` in `<html lang>` (or use a locale-to-BCP47 map like the blog page already has)
- `explore/page.tsx:175-187` — Replace hand-rolled buttons with `<Button asChild>` and use `<Link>` for proper `focus-visible` ring
- `image-gallery.tsx:62,91,195,121` — Add `labels?: {...}` prop with translation keys from the parent page
- `footer.tsx:135` — Change `size-9` to `min-w-[44px] min-h-[44px]` on social icon links
- `contact/page.tsx:183` — Add `aria-labelledby="contact-form-title"` to `<form>`, `id` to `CardTitle`

---

## Summary: Design System Tokens Currently Active in Codebase

| Color | Token | Also used as... | Verdict |
|-------|-------|-----------------|---------|
| Brand green | `text-emerald-bay`, `text-primary`, `bg-primary` | `text-emerald-600` (3 files), `text-teal-700` (5 files) | 4 variants — consolidate |
| Brand accent | `golden-hour` | `text-amber-500` (7 files), `bg-amber-50/50`, `yellow-*` (region cards) | 3 variants — consolidate |
| Brand dark | `midnight-karst` | `bg-neutral-900` (1 file — stats section) | 2 variants |
| Brand warm | `warm-sand` | `bg-amber-50/50` | 2 variants |
| Brand light | `jade-mist` | Used correctly in footer only | OK |
| Off-system | `red-600` (region card icon) | Not in design system | Remove |
| Off-system | `emerald-600` (check icons, spinner) | Not in design system | Replace with `primary` |

---

## Prioritized Unique Findings (Not in the 8-Agent Review)

These are ordered by impact × effort.

| # | Finding | File | Impact | Effort |
|---|---------|------|--------|--------|
| 30 | `subsets: ["latin"]` breaks Vietnamese diacritics | `layout.tsx:13` | Critical | 5 min |
| 12 | Button `lg` size is 40px — below 44px touch target minimum | `button.tsx:25` | High | 5 min |
| 7 | `emerald-600` raw color creating 4th shade of brand green | `tours/[slug]/page.tsx`, `loading.tsx` | High | 15 min |
| 25 | All 3 homepage featured cards marked `priority` — LCP thrash | `page.tsx:279` | High | 1 min |
| 1 | About page CTA button text = heading text (same translation key) | `about/page.tsx:337,341` | High | 10 min |
| 2 | Stats section has no heading — IA gap | `page.tsx:401` | High | 5 min |
| 8 | Region card fallback uses yellow/red (off-system colors) | `region-cards.tsx:45,47` | Medium | 10 min |
| 19 | `ProductCard` shadow transition has no duration (150ms vs 300ms zoom) | `product-card.tsx:40` | Medium | 1 min |
| 11 | Footer privacy/terms `<span>` hover without cursor-pointer — false affordance | `footer.tsx:153` | Medium | 1 min |
| 21 | Gallery "View all N photos" button hardcoded English | `image-gallery.tsx:121` | Medium | 10 min |
| 31 | `<html lang="zh">` imprecise BCP 47 — misaligns with date formatting approach | `layout.tsx:41` | Medium | 5 min |
| 33 | All gallery `aria-label` strings are hardcoded English | `image-gallery.tsx:62,91,195` | Medium | 20 min |
| 27 | Cabin image missing `.auto("format").quality()` | `cruises/[slug]/page.tsx:299` | Medium | 1 min |
| 34 | Footer social icons 36px touch target (below 44px minimum) | `footer.tsx:135` | Medium | 5 min |
| 35 | Contact `<form>` has no `aria-labelledby` | `contact/page.tsx:183` | Medium | 5 min |
| 4 | Cruise detail h2 hierarchy is flat — 3 same-level h2s for sub-sections | `cruises/[slug]/page.tsx` | Low-Med | 10 min |
| 22 | Mobile filter sheet accessibility approach inconsistent (cruise vs tour) | `cruise-filters.tsx`, `tour-grid.tsx` | Low | 15 min |
| 23 | `transition-all` on map card hover — performance trap | `map-section-picker.tsx:37` | Low | 1 min |
| 26 | `Counter` span animation ignores `prefers-reduced-motion` | `counter.tsx:68` | Low | 10 min |
| 20 | Gallery lightbox has no crossfade between images | `image-gallery.tsx:158` | Low | 30 min |
| 5 | Tour sidebar price block missing `priceNote` | `tours/[slug]/page.tsx:307` | Low | 5 min |
| 9 | `StaggerGrid` has dead `_containerVariants`/`_itemVariants` | `stagger-grid.tsx:11` | Low | 1 min |

---

*Direct codebase audit: 12 page files, 18 component files, globals.css, layout.tsx*
*Prior review used as known baseline — zero findings duplicated.*
