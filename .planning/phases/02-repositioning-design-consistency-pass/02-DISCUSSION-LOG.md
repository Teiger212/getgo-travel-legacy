# Phase 2: Repositioning + UI/UX Overhaul - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-23 (updated session — audit findings scope)
**Phase:** 02-repositioning-design-consistency-pass
**Areas discussed:** UX flow fixes, SEO & structured data, UI polish & impeccable, Performance, Brand (verified already done)

---

## Area Selection

| Option | Description | Selected |
|--------|-------------|----------|
| UX flow fixes | Sticky mobile CTAs, clickable cards, empty states, contact form pre-fill, homepage funnel gaps. 11 HIGH findings. | Yes |
| Brand & copy alignment | Homepage positions as Ha Long Bay-only, blog scoped to cruises, contact form excludes tours. 6 findings. | Yes (with note) |
| SEO & structured data | Missing JSON-LD on tours, broken OG images, sitemap gaps, no FAQ schema. 13 findings. | Yes |
| UI polish & impeccable | Dead footer links, explore layout, card heights, testimonial padding. 15 findings. | Yes |

**User's note on Brand:** "this is not true, maybe u have cached/outdated data? maybe im wrong? im 80% sure we tackled this already"
**Resolution:** Verified Plan 02-01 fixed site-level identity. Residual page-level copy issues (hero CTA, blog CTA, contact description) folded into UX fixes.

---

## Mobile CTA

| Option | Description | Selected |
|--------|-------------|----------|
| Sticky bottom bar | Fixed bar at bottom with price + 'Inquire Now' button. Standard travel site pattern. | Yes |
| Floating action button | Circular FAB in bottom-right corner. | |
| Reveal on scroll-up | Bottom bar that appears on scroll-up intent. | |

**User's choice:** Sticky bottom bar (recommended)

---

## CTA Context / Pre-fill

| Option | Description | Selected |
|--------|-------------|----------|
| URL params | Link to /contact?product=cruise-name&type=cruise | |
| Inline inquiry form | Expand form directly on detail page | |
| Keep as-is | Just link to /contact | |

**User's choice:** Other — "we haven't set up online payments, ideally would like to be able to book straight away online. how do we tackle this interim state?"
**Resolution:** URL params approach for now. Phase 4 has booking stub. Zoho CRM integration deferred.

---

## Card Clickability + Empty States

| Option | Description | Selected |
|--------|-------------|----------|
| Fix both | Make card clickable, add empty states with Clear filters | |
| Card clickable only | Fix card, skip empty states | |
| You decide | Claude handles both | |

**User's choice:** Other — "if we wrap the entire card with link then isnt the button redundant?"
**Resolution:** Yes — make entire card a link, remove the redundant button. Plus add empty states.

---

## Homepage Funnel

| Option | Description | Selected |
|--------|-------------|----------|
| Add tours section + fix CTAs | Add featured tours grid, change hero CTA | |
| Fix CTAs only | Update hero CTA text only | |
| You decide | Claude determines balance | |

**User's choice:** Other — "we should change the homepage completely and client wants a natural language search filter (maybe powered by some type of llm) and we might move the 3 region cards from the explore page there. we should add a 'homepage revamp' phase"
**Resolution:** Deferred to new Homepage Revamp phase. Phase 2 does minimal CTA text fixes only.

---

## Mobile Language Switcher

| Option | Description | Selected |
|--------|-------------|----------|
| Add to mobile nav | Add language switcher to mobile nav drawer | |
| Defer | Skip for now | |

**User's choice:** Other — "language switcher is sitting just next of the hamburger menu button, maybe focus on auto-detect system language"
**Resolution:** Audit false positive. Switcher exists. Auto-detect deferred.

---

## SEO Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Fix all SEO findings | JSON-LD, OG images, sitemap, title template, breadcrumbs, noindex. | Yes |
| Critical only | Just P0/P1 items | |
| You decide | Claude triages by impact | |

**User's choice:** Fix all SEO findings (recommended)

---

## FAQ Schema

| Option | Description | Selected |
|--------|-------------|----------|
| Skip FAQ schema | No FAQ content exists yet | Yes |
| Create basic FAQs | Write 3-5 questions per page | |
| Sanity-driven FAQs | Add FAQ schema type to CMS | |

**User's choice:** "we dont have yet, it should be added to one of the next phases or a phase of its own"

---

## UI Polish Approach

| Option | Description | Selected |
|--------|-------------|----------|
| Impeccable full pass | Run audit, polish, harden systematically | Yes |
| Cherry-pick P0/P1 only | Fix critical UI issues only | |
| You decide | Claude triages by visual impact | |

**User's choice:** Impeccable full pass (recommended)

---

## Contact Form

| Option | Description | Selected |
|--------|-------------|----------|
| Wire to email | Server action via Resend to gmail | |
| Coming soon state | Show message, mailto fallback | |
| Wire + confirmation | Full flow with toast | |

**User's choice:** Other — "we want to wire it to a CRM (probably zoho) - what is the best course of action for now?"
**Resolution:** Email via Resend now, Zoho CRM swap later. Form UI stays the same.

---

## Footer Legal Pages

| Option | Description | Selected |
|--------|-------------|----------|
| Placeholder pages | Create /privacy and /terms with boilerplate | Yes |
| Remove from footer | Remove links until content exists | |
| Link to external | Link to hosted docs | |

**User's choice:** Placeholder pages

---

## About Page Team Photos

| Option | Description | Selected |
|--------|-------------|----------|
| Initials avatars | Colored circles with initials | |
| Hide team section | Remove until content ready | |
| Generic icons | Person silhouette icons | |

**User's choice:** Other — "i think because assets come from sanity u were unable to 'see' them?" (attached screenshot showing photos loading correctly)
**Resolution:** Audit false positive. Team photos load from Sanity. No action needed.

---

## Performance Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Include in Phase 2 | Fix all 9 performance issues | Yes |
| Defer to later | Separate performance phase | |
| Critical only | Fix 3 HIGH items only | |

**User's choice:** Include in Phase 2

---

## Claude's Discretion

- Impeccable audit/polish execution details
- Specific spacing values for UI fixes
- Server action implementation (Resend config)
- WebSite SearchAction handling
- Privacy/terms placeholder content
- Header scroll handler debounce approach

## Deferred Ideas

- Homepage Revamp phase (NLP search, region cards, full redesign)
- Zoho CRM integration
- Auto-detect system language
- FAQ schema + content
