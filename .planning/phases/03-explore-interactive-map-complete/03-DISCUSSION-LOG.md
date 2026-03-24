# Phase 03: Explore / Interactive Map — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-24
**Phase:** 03-explore-interactive-map-complete
**Areas discussed:** Region data accuracy, Map interaction polish, Accessibility scope, Mobile region experience
**Mode:** Interactive (user-driven)

---

## Region Data Accuracy

### Q1: Region→product counts

| Option | Description | Selected |
|--------|-------------|----------|
| Live counts from Sanity | Query Sanity for actual tour/cruise count per region. Accurate but adds GROQ queries. | ✓ |
| Static counts from region data | Hardcode approximate counts in regions.ts. Fast but can drift. | |
| No counts shown | Just show region name, description, and link. | |

**User's choice:** Live counts from Sanity
**Notes:** Accuracy matters for trust.

### Q2: Empty region behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Link anyway, show empty state | Navigate to filtered page, show EmptyState component | |
| Hide the link | Don't show link if count is 0 | ✓ |
| Disable the link | Show grayed-out link with '0 cruises' | |

**User's choice:** Hide the link
**Notes:** User was "leaning towards hiding" and asked about disabling. Claude explained disabling creates visual noise, bad for SEO, and implies product should exist. User agreed to hide.

### Q3: URL-driven state

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, URL-driven state | Selected region in URL, shareable, back/forward works | ✓ |
| No, client-only state | Local state only, lost on refresh | |

**User's choice:** URL-driven state

### Q4: Verification approach

| Option | Description | Selected |
|--------|-------------|----------|
| E2E test the full flow | Playwright: click region → navigate → verify filter active | ✓ |
| Manual verification only | Check manually, no new tests | |
| Unit test the query | Test GROQ query returns correct results | |

**User's choice:** E2E test the full flow

---

## Map Interaction Polish

### Q1: Polish level

| Option | Description | Selected |
|--------|-------------|----------|
| Functional polish | Clean hover states, smooth transitions, clear indicators | |
| Minimal — keep as-is | Current state is functional enough | |
| High polish | Custom gradients, animated boundaries, tooltip overlays. Magazine-quality. | ✓ |

**User's choice:** High polish

### Q2: Creative direction

| Option | Description | Selected |
|--------|-------------|----------|
| Claude's creative direction | Design fitting editorial + organic aesthetic | ✓ |
| I have references | User shares examples | |

**User's choice:** "claude's creative direction + impeccable"
**Notes:** Use impeccable skills for polish pass.

### Q3: Section labels

| Option | Description | Selected |
|--------|-------------|----------|
| Alongside in sidebar | Current pattern — clean separation | ✓ |
| Overlaid on SVG | Labels on map regions | |
| Both | Labels on map + sidebar | |

**User's choice:** Alongside in sidebar

### Q4: Hover tooltip

**User's choice:** Keep existing tooltip (already implemented). Existing tooltip shows region name via animated motion.div. Optionally enhance during polish.

### Q5: Color scheme

| Option | Description | Selected |
|--------|-------------|----------|
| Subtle gradient fills | Soft gradients matching emerald/golden-hour palette | ✓ |
| Keep flat colors | Current flat fills are functional | |
| Satellite/terrain texture | Overlay terrain texture on provinces | |

**User's choice:** Subtle gradient fills

---

## Accessibility Scope

### Q1: Accessibility level

| Option | Description | Selected |
|--------|-------------|----------|
| SEO-relevant basics | ARIA labels, tab-focusable sections, reduced-motion fallback | ✓ |
| Full keyboard nav | Every clickable province tab-focusable with focus ring | |
| Skip accessibility | Leave as-is | |

**User's choice:** SEO-relevant basics
**Notes:** Consistent with user's stated preference for SEO-impact-only accessibility.

---

## Mobile Region Experience

### Q1: Mobile map approach

| Option | Description | Selected |
|--------|-------------|----------|
| Keep cards, polish them | Region cards work great. Polish card design. | |
| Add simplified mobile map | Tappable outline map above cards | |
| Cards + horizontal scroll | Region cards in horizontal carousel, swipeable | ✓ |

**User's choice:** "cards + horizontal scroll + polish them"
**Notes:** Horizontal carousel with polished cards. Use existing Embla Carousel.

### Q2: Card content

| Option | Description | Selected |
|--------|-------------|----------|
| Image + name + counts | Thumbnail, name, 'X tours · Y cruises' | |
| Image + name only | Just visual and name | |
| Image + name + description + counts | Full info card with description | ✓ |

**User's choice:** Image + name + description + counts

---

## Claude's Discretion

- Performance optimization approach
- Carousel pagination and snap behavior
- Map gradient color values and hover transitions
- SEO structured data additions
- Region card aspect ratios and image sizing

## Deferred Ideas

None.
