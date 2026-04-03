# Phase 19: Translation Quality - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-03
**Phase:** 19-translation-quality
**Areas discussed:** Locale disabling strategy, Vietnamese rewrite scope, Vietnamese voice & tone, Future locale re-enable

---

## Locale Disabling Strategy

| Option | Description | Selected |
|--------|-------------|----------|
| Full suppress (Recommended) | Hide from switcher + suppress from sitemap/hreflang + stop Accept-Language auto-redirect. Uses VISIBLE_LOCALES constant. | |
| UI-only filter | Just hide from language switcher. Googlebot still sees hreflang, browsers still auto-redirect. | ✓ |

**User's choice:** UI-only filter
**Notes:** User chose simplicity over SEO signal suppression. Accept-Language auto-redirect to ko/zh/ja remains active — user accepted this tradeoff.

---

## Vietnamese Rewrite Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Full rewrite (Recommended) | All 439 lines. Consistent quality across every surface. | ✓ |
| Priority namespaces only | Nav, homepage, metadata, contact, footer (~100 lines). | |

**User's choice:** Full rewrite
**Notes:** Company is Hanoi-based, Vietnamese visitors will drill deep into product pages.

---

## Vietnamese Voice & Tone

| Option | Description | Selected |
|--------|-------------|----------|
| Standard Northern (Recommended) | "Bạn" address, polite but warm, soft particles on CTAs. Matches Hanoi base. | ✓ |
| Southern colloquial | "Mình/bạn" intimacy, regional warmth. Risks alienating Northern audience. | |

**User's choice:** Standard Northern
**Notes:** None

---

## Future Locale Re-enable

| Option | Description | Selected |
|--------|-------------|----------|
| Slice languages array (Recommended) | Edit languages array in language-switcher.tsx. One file, no abstractions. | ✓ |
| Env var toggle | NEXT_PUBLIC_ENABLED_LOCALES env var. No code deploy but adds complexity. | |

**User's choice:** Slice languages array
**Notes:** None

---

## Vietnamese Rewrite Method

| Option | Description | Selected |
|--------|-------------|----------|
| Codex CLI consult mode | Use /codex with native Vietnamese context. Namespace by namespace review. | |
| Gemini API batch | Script sends vi.json through Gemini with brand voice instructions. Cheap, scriptable. | ✓ |
| Claude API batch | Same script approach using Claude. Better instruction following but uses Anthropic credits. | |
| Manual native review | Vietnamese speaker rewrites manually. Highest quality but needs a human. | |

**User's choice:** Gemini API batch
**Notes:** Cheaper than Claude API, can iterate programmatically.

---

## Claude's Discretion

- Script structure for Gemini API batch (chunking strategy, prompt design)
- Review/diff workflow for translation comparison

## Deferred Ideas

None — discussion stayed within phase scope
