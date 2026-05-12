# Cabin Multi-Photo Gallery

**Status:** Backlog (post-launch)
**Filed:** 2026-05-12
**Surface:** `/cruises/[slug]` — cabin section (now grid; see `src/components/cruise/cabin-types-grid.tsx`)

## Gap

Each cabin currently shows a single hero image. Source operators
(indochinatoday, vietnamescape, etc.) typically publish 3–6 photos per
cabin (bed, bathroom, balcony/terrace, view, sitting area). We're
choosing one and discarding the rest, which:

- Underweights cabins in the inquiry funnel — cabin selection is the
  biggest economic decision on a multi-night cruise and benefits most
  from photography depth.
- Makes the section feel catalog-flat rather than editorial.
- Loses signal that distinguishes near-identical cabin tiers (e.g.,
  Junior vs. Senior Suite on the same ship).

## Shape of the change

### Sanity schema (`cruise-translation.ts`)

Cabin entry currently has `image: { type: "image" }`. Options:

- **A.** Add `images: array of { type: "image", options: { hotspot: true } }`
  alongside `image`, where `image` stays as the hero / first card photo
  and `images[]` powers a gallery. Backwards-compatible.
- **B.** Replace `image` with `images[]`; first item is the hero. Cleaner
  long-term, requires a migration script + UI fallback during rollout.

Prefer A for the migration cost; revisit B once gallery shape is stable.

### Extractor (`scripts/extract-indochina-cabins.ts`,
`scripts/extract-vietnamescape-cabins.ts`)

Both extractors currently pick the first hero photo per cabin block.
Need to:

- Capture every photo inside the cabin DOM block (likely a swiper /
  carousel) — `<img>` and `data-src` lazy variants.
- De-duplicate by source URL (some sources double-list thumbnails).
- Upload all to Sanity, preserve order, return the ordered asset
  reference array.

Watch for: source pages sometimes embed unrelated ship photos in the
cabin slider — visually inspect the first few cruises before bulk
patching.

### UI (`cabin-types-grid.tsx`)

The current card has a single `<Image>` at the top. Add a gallery
treatment that doesn't break the grid rhythm. Two patterns to consider:

- **Inline carousel inside the card** — swipeable strip of photos with
  dot indicators. Keeps everything in-place; no modal needed. Fits the
  editorial direction.
- **Hero + lightbox** — keep the hero photo on the card; tap to open a
  full-screen gallery. Better for high-fidelity browsing but adds modal
  complexity and breaks the lightweight feel of the grid.

Mobile: the carousel pattern is more native to the form factor and
avoids modal stacking with the sticky inquiry CTA. Lean carousel
unless we already have a Lightbox primitive in use elsewhere.

### Mappers (`src/lib/cruise-mappers.ts` if it exists, otherwise the GROQ
projection in `src/sanity/lib/queries.ts`)

- Add `images[]` to the cabin projection with `urlFor()`-friendly asset
  references and LQIP.
- Keep `image` populated until B-migration happens — UI reads `image`
  as fallback when `images[]` is empty.

### Type regen

Run `pnpm typegen` after schema edits.

## Open questions

- Do we want a single canonical "hero" tagged per cabin, or just take
  the first photo of the array?
- Per-image `alt` text — auto-generated ("Bed view of Junior Suite") or
  CMS-editable? Lean auto for v1; editable as the CMS matures.
- Lightbox library or roll our own? If we ship a carousel inside the
  card, we don't need a lightbox at all for v1.
- How much does this expand the i18n surface? Image fields are
  language-agnostic; alt text would inherit per-locale via the
  `cabinTypes` translation pattern (no schema change needed beyond
  alt fields).

## Effort

Medium. ~1–2 days end-to-end if A-migration:

- Schema + typegen: <1h
- Extractor updates: 2–4h (per-source — indochina + vietnamescape)
- Bulk patch script + run: 1–2h
- Component carousel: 2–4h (editorial polish)
- QA across cruises with varied photo counts (1, 3, 6): 1h
