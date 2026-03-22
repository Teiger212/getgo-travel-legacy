# Quick Task 260322-v6d: Phase 0 follow-up

**Fixed 7 Biome warnings, unblocked sanity-typegen with 27 schema + 11 query types generated**

## Accomplishments
- Removed unused `routing` import from blog/[slug]/page.tsx
- Added `type="button"` to 6 buttons across cruise-filters, image-gallery, and language-switcher
- Biome warnings reduced from 32 → 25
- Fixed sanity-typegen blocker: `env.ts` non-null assertion → fallback `|| ""`
- Generated `src/sanity/types.generated.ts` with 27 schema types and 11 query result types
- Migrated typegen config from deprecated `sanity-typegen.json` to `sanity.cli.ts`
- Added `schema.json` to `.gitignore` (generated artifact)

## Files Modified
- src/sanity/env.ts — replaced `!` with `|| ""`
- src/sanity/types.generated.ts — auto-generated types (was placeholder)
- sanity.cli.ts — added typegen config
- sanity-typegen.json — deleted (deprecated)
- .gitignore — added schema.json
- src/app/[locale]/(site)/blog/[slug]/page.tsx — removed unused import
- src/components/cruise/cruise-filters.tsx — added type="button"
- src/components/cruise/image-gallery.tsx — added type="button" (4 instances)
- src/components/layout/language-switcher.tsx — added type="button"

## Commits
- `fe0e12d` — fix(a11y): add type=button to interactive buttons, remove unused import
- `65de7c5` — feat: unblock sanity-typegen, migrate config to sanity.cli.ts
