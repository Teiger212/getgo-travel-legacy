# Phase 19: Translation Quality - Context

**Gathered:** 2026-04-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Disable ko/zh/ja from the language selector UI and rewrite all Vietnamese translations to be natural, brand-voice-aligned, and culturally appropriate. Keep all locale infrastructure intact for future re-enablement.

</domain>

<decisions>
## Implementation Decisions

### Locale Disabling
- **D-01:** UI-only filter — remove ko/zh/ja from the `languages` array in `language-switcher.tsx`. Do NOT modify `config.ts`, `routing.ts`, sitemap, hreflang, or `generateStaticParams`. Pages at /ko/, /zh/, /ja/ continue to render (no 404s). Accept-Language auto-redirect to these locales remains active.
- **D-02:** No `VISIBLE_LOCALES` constant or env var abstraction. The switcher array is the only change point.

### Future Re-enable
- **D-03:** Re-enabling ko/zh/ja = add entries back to the `languages` array in `language-switcher.tsx`. One file, zero abstractions.

### Vietnamese Rewrite Scope
- **D-04:** Full rewrite of all 439 lines in `messages/vi.json`. No partial/priority approach — consistent quality across every namespace.
- **D-05:** Use Gemini API batch approach — script that sends vi.json (or namespace chunks) through Gemini with brand voice instructions. Iterate programmatically until quality is satisfactory.

### Vietnamese Voice & Tone
- **D-06:** Standard Northern Vietnamese register. "Bạn" second-person address throughout. Active voice, present tense.
- **D-07:** Soft sentence-final particles ("nhé", "nha") used sparingly on CTAs for warmth. No regional Southern markers.
- **D-08:** Avoid "Quý khách" (too formal/stiff) and passive constructions. Replace with direct "bạn" address to match English brand voice.
- **D-09:** Brand voice alignment: conversational but professional, genuinely enthusiastic, grounded in specifics, never salesy. Low-pressure CTAs.
- **D-10:** Content terminology in Vietnamese: "Ha Long" (two words), "du khách/khách" (travelers/guests) — never "khách du lịch" (tourists).

### Claude's Discretion
- Script structure for Gemini API batch (namespace chunking vs whole file, prompt engineering for brand voice)
- Review/diff workflow for comparing before/after translations

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Brand Voice
- `docs/DESIGN.md` — Brand personality, voice, tone, CTA style, content terminology
- `CLAUDE.md` §Content — "Ha Long" spelling, "travelers/guests" terminology

### i18n Infrastructure
- `src/i18n/config.ts` — Locale definitions (keep all 5 intact)
- `src/i18n/routing.ts` — Routing config (do not modify)
- `src/components/layout/language-switcher.tsx` — UI switcher (D-01 change point)
- `messages/vi.json` — Vietnamese translations (D-04 full rewrite target)
- `messages/en.json` — English source of truth for translation

### Middleware
- `src/proxy.ts` — next-intl middleware with Accept-Language detection (do not modify)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `messages/en.json` — English source file (439 lines), serves as translation source of truth
- `@google/generative-ai` — Already in dependencies, can be used for Gemini API batch script
- `scripts/` directory — Established pattern for one-off scripts (audit scripts, migration scripts)

### Established Patterns
- Translation files: flat JSON with dot-notation namespace keys (nav.*, homepage.*, common.*, etc.)
- Scripts use `tsx` runner: `pnpm exec tsx scripts/script-name.ts`
- Script output goes to `scripts/output/` (gitignored)

### Integration Points
- `language-switcher.tsx` line 10-16 — `languages` array is the single change point for disabling locales
- `messages/vi.json` — Direct file replacement after Gemini rewrite + review

</code_context>

<specifics>
## Specific Ideas

- Gemini API batch: send with brand voice instructions derived from DESIGN.md (conversational, warm, Northern register, "bạn" address, no "Quý khách")
- The company is Hanoi-based — Vietnamese visitors will drill deep into cruise/tour detail pages, so full rewrite is justified
- Current vi.json "reads like Google Translate — stiff, literal, impersonal" (roadmap description)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 19-translation-quality*
*Context gathered: 2026-04-03*
