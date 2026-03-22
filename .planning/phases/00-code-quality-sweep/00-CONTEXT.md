# Phase 0: Code Quality Sweep - Context

**Gathered:** 2026-03-22
**Status:** Ready for planning

<domain>
## Phase Boundary

Fix all functional bugs, clean up architecture (Product abstraction, sanity-typegen, DRY extraction), and align conventions across the codebase. No new features — this is pure code quality improvement before CI/CD gates go up in Phase 1.

</domain>

<decisions>
## Implementation Decisions

### Claude's Discretion

All implementation decisions for Phase 0 are at Claude's discretion. The audit reports (7 files in `.planning/research/CODE-QUALITY-*.md`) provide complete specifications for every issue. Key decisions:

- **Fallback strategy:** Claude decides whether pages 404 or show fallback data — as long as it's consistent and no page silently shows another product's data
- **Product abstraction depth:** Claude decides `BaseProduct` type shape and how far to unify cruises/tours — must support adding Packages later
- **sanity-typegen scope:** Claude decides whether to auto-generate all types or just the drifted ones
- **On-demand ISR:** Switch from `revalidate = 60` to tag-based on-demand revalidation via Sanity webhook
- **File moves:** Claude decides exact file placement for minor structural cleanup (analytics.tsx, portable-text.tsx, i18n-metadata.ts)
- **Shared filter bar:** Claude decides component API and how much to share between cruise/tour filters
- **generateMetadata builder:** Claude decides abstraction shape

### Fixed Constraints
- Remove `api.getgotravel.com.vn` from next.config.ts (unused)
- Remove `unsafe-eval` from CSP
- Add `frame-src` for YouTube embeds
- All `next/navigation` imports must be replaced with `@/i18n/navigation`
- GROQ injection: validate locale/region against allowlists in server action
- No page file over 400 lines after splits

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Code Quality Audit Reports
- `.planning/research/CODE-QUALITY-AUDIT.md` — Pages audit: 3 bugs, inline helpers, large files, duplicated code, data fetching issues
- `.planning/research/CODE-QUALITY-COMPONENTS.md` — Components audit: wrong imports, duplicated filter UI, oversized map, naming collisions
- `.planning/research/CODE-QUALITY-DATA.md` — Data layer audit: type drift, query inconsistencies, CSP issues, revalidation gaps
- `.planning/research/CODE-QUALITY-REVIEWER.md` — Code Reviewer audit: 7 HIGH bugs (CSP frame-src, GROQ injection, blog dates, nested main), performance (Framer Motion bundle)
- `.planning/research/CODE-QUALITY-ARCHITECTURE.md` — Architecture audit: no Product abstraction, implicit data contracts, scattered config, monolithic pages
- `.planning/research/CODE-QUALITY-STRUCTURE.md` — Folder structure audit: minor file moves, hook extraction
- `.planning/research/CODE-QUALITY-RENDERING.md` — Rendering strategy: switch to on-demand ISR, add Suspense streaming for homepage

### Project References
- `.planning/ROADMAP.md` — Phase 0 plans 0.1, 0.2, 0.3 with full item lists and success criteria
- `.planning/REQUIREMENTS.md` — QUAL-01, QUAL-02, QUAL-03 requirement definitions
- `.planning/codebase/CONVENTIONS.md` — Established code patterns to follow during refactoring
- `.planning/codebase/ARCHITECTURE.md` — Current architecture to understand before restructuring

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ProductCard` in `components/shared/` — already partially shared between cruises/tours, extend with `BaseProduct` type
- `sanityFetch` wrapper in `sanity/lib/fetch.ts` — central point for ISR strategy change
- `cn()` utility — well-established pattern for class composition
- `FadeIn`, `StaggerChildren` — animation wrappers to lazy-load

### Established Patterns
- Parent+child Sanity schema pattern (cruise, tour, teamMember, testimonial) — follow for any schema changes
- `getTranslations`/`useTranslations` i18n pattern — follow for extracting hardcoded strings
- `generateStaticParams` cross-product pattern — standardize locale import source

### Integration Points
- `api/revalidate/route.ts` — switch from revalidatePath to revalidateTag
- `next.config.ts` — CSP changes, remote pattern cleanup
- `sanity/types.ts` — replace with sanity-typegen output
- `sanity/lib/queries.ts` — standardize translation fallback helper

</code_context>

<specifics>
## Specific Ideas

No specific requirements — audit reports contain all specifications. User wants thorough cleanup before advancing to features.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 00-code-quality-sweep*
*Context gathered: 2026-03-22*
