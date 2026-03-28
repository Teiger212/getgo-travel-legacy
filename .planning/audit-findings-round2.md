# Quality Audit Round 2 — Architecture, CSS, shadcn, Components

## Architecture + State Management

### HIGH
| # | Issue | File |
|---|-------|------|
| A1 | Explore/terms/privacy pages still have sequential getTranslations | `explore/page.tsx:39`, `terms/page.tsx:37`, `privacy/page.tsx:37` |
| A2 | BookingStub Suspense has no fallback skeleton (blank booking CTA during SSR) | `cruises/[slug]/page.tsx:382` |
| A3 | TourGrid receives ALL tours as client props — no pagination, 50KB+ payload | `tours/page.tsx:30` |
| A4 | Sanity-to-CardData mapping duplicated 5+ times with drift risk | `actions.ts`, `explore/page.tsx`, `related-products.tsx`, `cruises/page.tsx`, `page.tsx` |

### MEDIUM
| # | Issue | File |
|---|-------|------|
| A5 | StaggerGrid is "use client" but just a div — forces children into client bundle | `stagger-grid.tsx:25` |
| A6 | EmptyState is "use client" with no client behavior | `empty-state.tsx:1` |
| A7 | ContactForm reads booking params from useSearchParams (could be server props) | `contact-form.tsx:19-24` |
| A8 | BookingStub duplicates guests state between useState and URL params | `booking-stub.tsx:57` |
| A9 | ListingPageLayout duplicates heading markup in both conditional branches | `listing-page-layout.tsx:31-51` |
| A10 | Framer Motion (~33KB) in critical path via FadeIn on every listing page | Multiple |

### LOW
| # | Issue | File |
|---|-------|------|
| A11 | fetchAllTours is "use server" but used for initial data loading (misleading) | `tours/actions.ts:100` |
| A12 | useReducedMotion called per-item in StaggerGridItem/StaggerItem (N calls) | `stagger-grid.tsx:40`, `stagger-children.tsx:113` |
| A13 | date-fns imported in BookingStub for 2 format calls (could use native Intl) | `booking-stub.tsx:3` |
| A14 | Inline SVG arrows duplicated across 3 explore components (lucide has these) | `map-section-picker.tsx`, `map-detail-view.tsx` |
| A15 | RegionCarousel rendered+hydrated on desktop despite lg:hidden (wasted work) | `explore/page.tsx:106` |

## Listing Pages — CSS, shadcn, Components

### HIGH
| # | Issue | File |
|---|-------|------|
| L1 | Hardcoded `"{cabinCount} cabins"` in CruiseGrid — visible i18n bug | `cruise-grid.tsx` |
| L2 | CruiseFilters/TourFilters ~80% duplicate code (~150 lines each) | `cruise-filters.tsx`, `tour-grid.tsx` |
| L3 | `!important` override on filter sheet max-height | `cruise-filters.tsx` |
| L4 | Mobile filter sheet and desktop sidebar markup duplicated | `cruise-filters.tsx`, `tour-grid.tsx` |

### MEDIUM
| # | Issue | File |
|---|-------|------|
| L5 | `aspect-[16/9]` should be `aspect-video` (Tailwind built-in) | Multiple files |
| L6 | `style={{ maxHeight: "60vh" }}` inline — use `max-h-[60vh]` | `tour-grid.tsx:305`, `cruise-filters.tsx:250` |
| L7 | RegionCards component exists but is never imported (dead code) | `region-cards.tsx` |
| L8 | ProductCard price hardcodes `$` symbol — not locale-aware | `product-card.tsx:103` |

### LOW
| # | Issue | File |
|---|-------|------|
| L9 | ProductCard defaults `fromLabel`/`perGuestLabel` to English | `product-card.tsx:43-44` |
| L10 | Explore page doesn't pass fromLabel/perGuestLabel to ProductCards | `explore/page.tsx` |
| L11 | Blog images missing explicit loading="lazy" | `blog/page.tsx:106` |

## Detail + Static Pages — CSS, shadcn, Components

### CRITICAL
| # | Issue | File |
|---|-------|------|
| D1 | Contact form toast/label strings hardcoded English (visible in production) | `contact-form.tsx:58-77,141` |
| D2 | ImageGallery all strings hardcoded English ("+N more", "View all photos") | `image-gallery.tsx:104,120` |
| D3 | Blog fallback body is 90 lines of hardcoded English prose | `blog/[slug]/page.tsx:199-288` |
| D4 | sr-only heading "Our Track Record" hardcoded English on homepage | `page.tsx:362` |

### HIGH
| # | Issue | File |
|---|-------|------|
| D5 | `aspect-[16/9]` → `aspect-video` on cruise cabin + blog images | `cruises/[slug]:331,347`, `blog/[slug]:172,186` |
| D6 | Inconsistent image quality: hero 85 on Image + 80 on Sanity URL (conflicting) | `page.tsx:235,243` |
| D7 | Header logo images missing `sizes` attribute | `header.tsx:73-95` |
| D8 | Fallback stats mismatch: homepage "15,000+ Happy Travelers" vs about "500+" | `page.tsx` vs `about/page.tsx` |

### MEDIUM
| # | Issue | File |
|---|-------|------|
| D9 | Cruise detail IIFE for gallery images (readability) | `cruises/[slug]:145-195` |
| D10 | Related products Suspense has no fallback skeleton | `cruises/[slug]:406`, `tours/[slug]:288` |
| D11 | Blog post redundant optional chaining after notFound() guard | `blog/[slug]:99-106` |
| D12 | `min-h-[44px]` should be `min-h-11` (Tailwind utility) | `cruises/[slug]:312` |
| D13 | Lightbox hides Dialog close button with `[&>button]:hidden` then reimplements | `image-gallery.tsx:126` |
| D14 | BookingStub `${cabin.price}` hardcodes dollar sign | `booking-stub.tsx:213` |

### LOW
| # | Issue | File |
|---|-------|------|
| D15 | Inconsistent gap-1 vs gap-1.5 between icon+text in detail info bars | Multiple detail pages |
| D16 | `aspect-[16/10]` is a one-off — review if intentional or should be aspect-video | `cruises/[slug]:175` |
| D17 | Homepage fallbackIconMap duplicates @/lib/icon-map.ts | `page.tsx:163-168` |
| D18 | Footer link key uses concatenation (collision risk) | `footer.tsx:40` |
| D19 | PriceDisplay hardcodes $ (same as L8/D14) | `price-display.tsx:21` |

## Design System: Raw Tailwind vs Semantic Tokens

### Analysis

The codebase uses a mix of shadcn semantic tokens and raw Tailwind palette classes:

| Token type | Usage | Where |
|------------|-------|-------|
| `text-foreground` (semantic) | 56 occurrences | 25 files |
| `text-muted-foreground` (semantic) | 81 occurrences | 38 files |
| `text-neutral-*` (raw) | **24 occurrences** | 9 files |
| `bg-neutral-*` (raw) | **42 occurrences** | 14 files |
| `border-neutral-*` (raw) | 3 occurrences | 3 files |
| `text-amber-*` / `text-red-*` etc. (raw) | 3 occurrences | 2 files |

### What should migrate to semantic tokens

**Text colors (24 raw → semantic):**
- `text-neutral-400` → `text-muted-foreground/60` or a new `--color-text-subtle`
- `text-neutral-500` → `text-muted-foreground` (already exists, just not used everywhere)
- `text-neutral-600` → `text-muted-foreground` or `text-foreground/70`
- `text-neutral-900` → `text-foreground` (already exists)

**Background colors (42 raw → semantic):**
- `bg-neutral-100` (skeletons/placeholders) → `bg-muted` (shadcn already provides this)
- `bg-neutral-200` (skeletons/loading) → `bg-muted` or a new `--color-bg-skeleton`
- `bg-neutral-900` (stats section) → already intentional (documented in code comment)

**Border colors (3 raw):**
- `border-neutral-200` → `border-border` (shadcn provides this)

### Recommended approach

1. Map raw neutrals to existing shadcn tokens where possible (`text-muted-foreground`, `bg-muted`, `border-border`)
2. Add 1-2 new semantic tokens for gaps: `--color-text-subtle` (lighter than muted), `--color-bg-skeleton`
3. Mechanical find-and-replace across ~25 files
4. Keep brand tokens (`emerald-bay`, `golden-hour`, etc.) as-is — they're already semantic

### Impact
- **Consistency:** One place to adjust all muted text / skeleton colors
- **Theming:** If warm grays or different neutral scale wanted later, single change
- **Scale:** ~69 raw neutral usages across ~25 files — moderate migration effort
