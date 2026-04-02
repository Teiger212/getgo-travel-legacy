# Phase 13: Page Polish: Blog - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-02
**Phase:** 13-page-polish-blog
**Areas discussed:** Phase scope, CTA editorial tone, CTA visual treatment, Fallback behavior, PortableText typography, Blog card differentiation, Mobile reading experience, Article metadata display

---

## Phase Scope

| Option | Description | Selected |
|--------|-------------|----------|
| CTA only (rescoped) | Just contextual catalog links. 2 files, tight scope. | |
| Full blog polish | CTAs + typography + reading experience + card differentiation. 4-6 files, matches roadmap. | ✓ |
| CTA + typography only | CTAs + PortableText prose styling. Skip listing cards. | |

**User's choice:** Full blog polish (Recommended)
**Notes:** Matches the roadmap intent. The 13-DECISIONS.md rescoping was too narrow.

---

## CTA Editorial Tone

| Option | Description | Selected |
|--------|-------------|----------|
| Warm editorial | Category-templated friendly copy. One template per category. | ✓ |
| Functional bridge | Short and scannable: "Browse Ha Long Bay cruises." | |

**User's choice:** Warm editorial (Recommended)
**Notes:** None

---

## CTA Visual Treatment

| Option | Description | Selected |
|--------|-------------|----------|
| Inline editorial | No box, sentence-form with links, magazine sign-off feel. | ✓ |
| Restyled box | Keep CtaSection but swap to warm-sand, drop SectionHeader. | |
| Hybrid | Warm-sand container with italic sentence copy inside. | |

**User's choice:** Inline editorial (Recommended)
**Notes:** None

---

## Fallback Behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Generic CTA | Current /cruises + /contact fallback. | |
| Tours + contact | /tours + /contact. More neutral for non-cruise posts. | ✓ |
| No CTA | Show nothing if no contextual match. | |

**User's choice:** Tours + contact
**Notes:** User chose the more neutral option over keeping /cruises default.

---

## PortableText Typography

| Option | Description | Selected |
|--------|-------------|----------|
| Full editorial upgrade | All 4 changes: headings, blockquotes, body spacing, image breakouts. | ✓ (modified) |
| Body + blockquotes only | Just the two highest-ROI changes. | |
| You decide | Claude picks. | |

**User's choice:** Full editorial upgrade, with modifications:
1. Use `text-lg` (semantic) not `text-[17px]` (arbitrary) for body text
2. Blockquote accent: subtle emerald border, NOT golden-hour quote glyph (flagged as kitsch)

**Follow-up: Blockquote style**

| Option | Description | Selected |
|--------|-------------|----------|
| Typography-only | Large italic text, no decorative elements. | |
| Subtle emerald accent | Thin emerald-bay left border (2px) with large italic text. | ✓ |
| Neutral quote mark | Large opening quote glyph in neutral-300. | |

**User's choice:** Subtle emerald accent
**Notes:** Golden-hour accent was explicitly rejected as kitsch.

---

## Blog Card Differentiation

| Option | Description | Selected |
|--------|-------------|----------|
| Hero-first | First post gets cinematic hero treatment. | ✓ |
| Category color accents | Colored border-top stripe per category on all cards. | |
| Both | Hero-first + category accents. | |
| You decide | Claude picks. | |

**User's choice:** Hero-first (Recommended)
**Notes:** None

---

## Mobile Reading Experience

| Option | Description | Selected |
|--------|-------------|----------|
| Recommended package | Tighter prose, responsive font, full-bleed hero. Skip progress bar and back-to-top. | |
| Add progress bar too | Same + thin sticky reading progress bar. | ✓ |
| You decide | Claude picks. | |

**User's choice:** Add progress bar too
**Notes:** User wants progress bar despite "content over chrome" principle.

---

## Article Header Layout

| Option | Description | Selected |
|--------|-------------|----------|
| Hero image first | Full-width hero above fold, then metadata. Photography-forward. | ✓ |
| Magazine header | Metadata + author first, image below title. Trust-building. | |
| You decide | Claude picks. | |

**User's choice:** Hero image first (Recommended)
**Notes:** Sub-decisions accepted as recommended: block author layout, "5 min read", absolute dates, category badge above title.

---

## Claude's Discretion

- Editorial CTA copy per category (exact wording)
- Hero card aspect ratio
- Progress bar styling
- Image breakout margins
- Author credentials display format

## Deferred Ideas

None — discussion stayed within phase scope
