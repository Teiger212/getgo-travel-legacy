# Pre-Launch Architecture Notes

## Tour Pagination + Server-Side Filtering

**Context:** TourGrid currently loads ALL tours as client props. At 150 tours (6-month target), this is ~75KB inline JSON — too heavy for 60% mobile audience.

**Decision needed:** Move to server-side filtering. The paginated server action (`fetchTours`) already exists but only supports region filtering. Needs extending to all filter types (bestFor, tourType, price range, etc.).

**Approach:** Option 1 (server-side filtering) — filter changes trigger server action with GROQ params, returns paginated results. Sanity CDN is fast enough for this. Debounce filter changes for snappy UX.

**When:** Before launch, after tour catalog exceeds ~50 items.

---

## Verify 7 "luxury 5-star" cruise `durationNights` defaults

**Context:** During the cruise/tour shape alignment refactor (branch `refactor/cruise-tour-shape-alignment`, 2026-04-10), the pre-migration audit (`scripts/audit-duration-strings.ts`) found 8 cruise parent docs with null `durationNights`. The fix script (`scripts/fix-cruise-duration-nights.ts`) auto-resolved 1 (the obvious day trip) and defaulted the remaining 7 to `durationNights = 1` (standard Ha Long Bay overnight cruise) without verifying against the actual itinerary on each product.

**The 7 cruises defaulted to `durationNights = 1`:**
- `imported-cruise-indochina-aqua-of-the-sea-cruise-luxury-5-star-in-lan-ha-bay` — Aqua Of The Sea Cruise: Luxury 5-Star in Lan Ha Bay
- `imported-cruise-indochina-aquamarine-halong-bay-luxury-5-star-cruises` — Aquamarine Ha Long Bay Luxury 5-Star Cruises
- `imported-cruise-indochina-halong-bay-4-star-cruise` — Ha Long Bay 4-Star Cruise – Experience Mid-Range Luxury
- `imported-cruise-indochina-heritage-cruise-luxury-5-star-in-lan-ha-bay` — Heritage Cruise: Luxury 5-Star in Lan Ha Bay
- `imported-cruise-indochina-la-casta-cruise-luxury-5-star-in-lan-ha-bay` — La Casta Cruise: Luxury 5-Star in Lan Ha Bay
- `imported-cruise-indochina-rita-5-star-cruise-in-lan-ha-bay` — Rita 5 Star Cruise in Lan Ha Bay
- `imported-cruise-indochina-victory-star-cruise-luxury-5-star-in-halong-bay` — Victory Star Cruise: Luxury 5-Star in Ha Long Bay

**What to verify for each:**
1. Open the cruise in Sanity Studio (staging dataset)
2. Check the English `cruiseTranslation` doc's `itinerary[]`, `cabinTypes[]`, and any narrative fields for real duration (e.g. "2 nights / 3 days" in the fullDescription)
3. Cross-reference the original source page on indochinatodaytravel.com if needed (e.g. via Jina Reader: `curl https://r.jina.ai/https://indochinatodaytravel.com/...`)
4. If the actual duration is ≠ 1 night, update `durationNights` on the parent cruise doc in Studio

**Likely reality:** most Ha Long Bay 5-star luxury cruises in the market are 1-night (2D/1N) or 2-night (3D/2N). The default of 1 is probably correct for ~70% but wrong for the 2-night ones.

**Impact if left as-is:** filter bucket on cruise listings may show these cruises as "overnight" (1 night) when they're actually "multi" (2+ nights). Display label on cards shows "2 Days / 1 Night" via the formatter when it should be "3 Days / 2 Nights". Not broken, just wrong metadata.

**When:** Next data quality pass, before launch OR during the first post-launch audit. Not a launch blocker.

**Owner:** TBD (editorial)

---

## Verify 24+ cruises with implausible `durationDays` (>= 5 days)

**Context:** During the cruise/tour shape refactor migration dry-run on 2026-04-10, the cruise `durationDays` distribution revealed an additional cluster of data quality issues NOT caught by `scripts/audit-duration-strings.ts` (because the parent and translation values are internally consistent — both are wrong together).

**Distribution on staging after the migration:**
```
1 day:       11 cruises  (day trips — correct)
2 days:      24 cruises  (overnight 1N — typical)
3 days:      43 cruises  (2N — common)
4 days:       1 cruise   (3N — plausible)
5 days:      15 cruises  SUSPECT
6 days:       1 cruise   SUSPECT
7 days:       3 cruises  SUSPECT
8 days:       3 cruises  SUSPECT
9 days:       3 cruises  SUSPECT
10+ days:    ~9 cruises  SUSPECT
```

**Reality check:** typical Ha Long Bay and Mekong Delta cruises are 1-3 days (0-2 nights). Luxury cruises occasionally run 4 days / 3 nights. Anything >= 5 days is almost certainly a data entry error where the import pipeline captured the wrong value as `durationNights` (possibly confused with something like number of cabins, deck count, or page-view metadata).

**Impact if left as-is:** these ~33 cruises show as multi-week trips in filter buckets and card metadata. Not broken, just implausible and would damage credibility if a traveler compared against industry norms.

**What to verify for each:**
1. Open the cruise in Sanity Studio
2. Check `cruiseTranslation.itinerary[]` — a 16-day cruise should have 16 day entries, a 2-day cruise should have 2
3. Cross-reference the source page on indochinatodaytravel.com via Jina Reader
4. Update `durationNights` on the parent cruise doc in Studio to the correct value (usually 0, 1, 2, or 3)
5. Re-run `scripts/audit-duration-strings.ts` to verify everything still passes

**Owner:** TBD (editorial). Same data quality pass as the 7 "luxury 5-star" note above — these two concerns belong together.

**When:** Next data quality pass. Before launch is ideal; post-launch is acceptable because the wrong values don't break anything, just look implausible.
