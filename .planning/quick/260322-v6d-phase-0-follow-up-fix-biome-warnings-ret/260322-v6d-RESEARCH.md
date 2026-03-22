# Quick Task 260322-v6d: Sanity TypeGen Research

## Problem
`sanity schema extract` fails with "Invalid studio config format" error.

## Root Cause
**NOT `"use client"`** — that directive works fine. The real blocker is `src/sanity/env.ts`:

```ts
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!
```

The `!` non-null assertion on an undefined env var makes `projectId = undefined` when the Sanity CLI runs outside the Next.js runtime. `defineConfig({ projectId: undefined })` returns an invalid config.

## Fix Applied
Changed `env.ts` to use a fallback:
```ts
export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || ""
```

## Results
- Schema extraction: 27 schema types extracted to `schema.json`
- TypeGen: 11 query result types generated to `src/sanity/types.generated.ts`
- 5 queries using `translationJoin()` helper failed (dynamic string interpolation can't be statically analyzed) — these are the cruise list/featured and tour queries that use the shared translation helper
- `npm run typegen` works end-to-end
- `npx tsc --noEmit` passes with generated types

## Remaining Work
- Wire generated types into codebase (replace manual `SanityCruise`/`SanityTour` where possible)
- Move typegen config from `sanity-typegen.json` to `sanity.cli.ts` (deprecated warning)
- Consider switching queries from `translationJoin()` to inline groq for full typegen coverage

## Sources
- [Sanity TypeGen docs](https://www.sanity.io/docs/apis-and-sdks/sanity-typegen)
- [Configuring typegen in CLI config](https://www.sanity.io/docs/help/configuring-typegen-in-sanity-cli-config)
- [Schema extraction lesson](https://www.sanity.io/learn/course/typescripted-content/extracting-your-schema)
