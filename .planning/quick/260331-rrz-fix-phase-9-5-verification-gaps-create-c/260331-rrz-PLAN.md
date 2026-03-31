---
phase: 09.5-cross-page-design-consistency
plan: gap-closure
type: execute
wave: 1
depends_on: []
files_modified:
  - src/components/shared/content-page-layout.tsx
  - src/app/[locale]/(site)/about/page.tsx
  - src/app/[locale]/(site)/privacy/page.tsx
  - src/app/[locale]/(site)/terms/page.tsx
  - src/app/[locale]/(site)/blog/page.tsx
  - src/app/[locale]/(site)/explore/page.tsx
autonomous: true
must_haves:
  truths:
    - "ContentPageLayout component exists at src/components/shared/content-page-layout.tsx"
    - "About page uses ContentPageLayout with left-aligned H1 (not centered)"
    - "Privacy and Terms pages use ContentPageLayout"
    - "All listing pages (cruises, tours, blog, explore) have clean white headers — no headerClassName overrides"
  artifacts:
    - path: "src/components/shared/content-page-layout.tsx"
      provides: "Shared layout for content pages (About, Privacy, Terms)"
      exports: ["ContentPageLayout", "ContentPageLayoutProps"]
    - path: "src/app/[locale]/(site)/about/page.tsx"
      provides: "About page using ContentPageLayout"
      contains: "ContentPageLayout"
    - path: "src/app/[locale]/(site)/privacy/page.tsx"
      provides: "Privacy page using ContentPageLayout"
      contains: "ContentPageLayout"
    - path: "src/app/[locale]/(site)/terms/page.tsx"
      provides: "Terms page using ContentPageLayout"
      contains: "ContentPageLayout"
  key_links:
    - from: "src/app/[locale]/(site)/about/page.tsx"
      to: "src/components/shared/content-page-layout.tsx"
      via: "import { ContentPageLayout }"
      pattern: "ContentPageLayout"
    - from: "src/app/[locale]/(site)/blog/page.tsx"
      to: "src/components/shared/listing-page-layout.tsx"
      via: "ListingPageLayout without headerClassName"
      pattern: "ListingPageLayout"
---

<objective>
Close two verification gaps from Phase 9.5 execution:

1. Create ContentPageLayout and migrate About/Privacy/Terms to use it (D-02, D-03)
2. Remove incorrect warm-sand headerClassName from Blog and Explore listing pages (D-01)

Purpose: Complete the cross-page design consistency phase — these are the only remaining gaps.
Output: 6 files modified, 1 new component created.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/phases/09.5-cross-page-design-consistency/09.5-CONTEXT.md
@.planning/phases/09.5-cross-page-design-consistency/09.5-VERIFICATION.md
@src/components/shared/listing-page-layout.tsx

<interfaces>
<!-- Reference component: ListingPageLayout -->
From src/components/shared/listing-page-layout.tsx:
```typescript
import type { ReactNode } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import type { BreadcrumbEntry } from "@/components/layout/breadcrumbs"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { cn } from "@/lib/utils"

export interface ListingPageLayoutProps {
  title: string
  description: string
  breadcrumbs: BreadcrumbEntry[]
  locale: string
  children: ReactNode
  className?: string
  headerClassName?: string
}
```

From src/components/layout/breadcrumbs.tsx:
```typescript
export interface BreadcrumbEntry {
  label: string
  href?: string
}
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create ContentPageLayout and migrate About/Privacy/Terms</name>
  <files>
    src/components/shared/content-page-layout.tsx
    src/app/[locale]/(site)/about/page.tsx
    src/app/[locale]/(site)/privacy/page.tsx
    src/app/[locale]/(site)/terms/page.tsx
  </files>
  <action>
**Create `src/components/shared/content-page-layout.tsx` (per D-02):**

Model on ListingPageLayout but with these differences:
- `description` is OPTIONAL (string | undefined) — Privacy/Terms don't need it
- NO `headerClassName` prop — no warm-sand concept for content pages
- Same container: `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`
- Same Breadcrumbs component usage
- H1: `text-4xl font-semibold tracking-tight text-foreground sm:text-5xl` (per D-10 — note font-SEMIBOLD not font-bold)
- Description (when present): `mt-5 text-lg leading-relaxed text-muted-foreground sm:mt-6`
- Wrap H1+description in `FadeIn direction="up" className="max-w-3xl"` (same as ListingPageLayout)
- Main wrapper: `<main className={cn("py-6 sm:py-9", className)}>` (same spacing as ListingPageLayout)
- Children rendered after the header inside the container

Interface:
```typescript
export interface ContentPageLayoutProps {
  title: string
  description?: string
  breadcrumbs: BreadcrumbEntry[]
  locale: string
  children: ReactNode
  className?: string
}
```

**Migrate `about/page.tsx` (per D-03):**
- Replace `<main>` wrapper with `<ContentPageLayout>` passing title={t("heroTitle")}, description={t("heroDescription")}, breadcrumbs, locale
- REMOVE the entire Hero section (lines 92-107 in current file) — ContentPageLayout handles H1+description+breadcrumbs
- The JsonLdScript goes INSIDE ContentPageLayout as first child
- All remaining sections (Story, Trust Stats, Values, Team, CTA) stay as children — preserve their content exactly
- This makes H1 LEFT-ALIGNED (not centered) per D-03

**Migrate `privacy/page.tsx`:**
- Replace `<main className="py-16 sm:py-24">` and inner container with `<ContentPageLayout>` passing title={t("privacyTitle")}, breadcrumbs, locale. No description prop.
- The prose content div becomes a direct child of ContentPageLayout
- Remove redundant Breadcrumbs + FadeIn + h1 (ContentPageLayout handles these)
- Keep the prose content (the body text with email link) as children

**Migrate `terms/page.tsx`:**
- Same pattern as privacy. Replace hand-rolled layout with `<ContentPageLayout>` passing title={t("termsTitle")}, breadcrumbs, locale. No description.
- Keep the prose body content as children
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel/.claude/worktrees/phase-9-homepage && pnpm exec tsc --noEmit 2>&1 | tail -20</automated>
  </verify>
  <done>
- content-page-layout.tsx exists with ContentPageLayout + ContentPageLayoutProps exports
- About page uses ContentPageLayout, H1 is left-aligned (no text-center), no max-w-3xl centered hero
- Privacy page uses ContentPageLayout, no hand-rolled main/container/breadcrumbs
- Terms page uses ContentPageLayout, no hand-rolled main/container/breadcrumbs
- TypeScript compiles with no errors
  </done>
</task>

<task type="auto">
  <name>Task 2: Remove warm-sand headerClassName from Blog and Explore</name>
  <files>
    src/app/[locale]/(site)/blog/page.tsx
    src/app/[locale]/(site)/explore/page.tsx
  </files>
  <action>
Per D-01: All listing pages should have clean white headers. Cruises and Tours already have this (Plan 02 removed their warm-sand). Blog and Explore still have incorrect overrides added by Plan 01.

**In `blog/page.tsx` (line 79):**
Remove the entire `headerClassName` prop from the ListingPageLayout JSX. The line currently reads:
```
headerClassName="bg-warm-sand/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-8 rounded-xl"
```
Delete this prop entirely. The ListingPageLayout renders a plain heading when no headerClassName is provided.

**In `explore/page.tsx` (line 72):**
Remove the entire `headerClassName` prop from the ListingPageLayout JSX. Same value as blog — delete it entirely.

After removal, all 4 listing pages (cruises, tours, blog, explore) will have consistent clean white headers with no background tint.
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel/.claude/worktrees/phase-9-homepage && grep -rn "headerClassName" src/app/[locale]/\(site\)/blog/page.tsx src/app/[locale]/\(site\)/explore/page.tsx src/app/[locale]/\(site\)/cruises/page.tsx src/app/[locale]/\(site\)/tours/page.tsx 2>/dev/null; echo "Exit: $? (0 with no matches = PASS)"</automated>
  </verify>
  <done>
- No listing page (cruises, tours, blog, explore) contains headerClassName
- All 4 listing pages render with clean white headers per D-01
- TypeScript still compiles (no broken props)
  </done>
</task>

</tasks>

<verification>
1. `pnpm exec tsc --noEmit` — zero type errors
2. `grep -rn "headerClassName" src/app/` — only appears in listing-page-layout.tsx definition, not in any page usage
3. `grep -rn "ContentPageLayout" src/` — found in content-page-layout.tsx (definition) + about/page.tsx + privacy/page.tsx + terms/page.tsx
4. `grep "text-center" src/app/[locale]/(site)/about/page.tsx` — no matches (H1 is left-aligned per D-03)
5. `pnpm build` — production build succeeds
</verification>

<success_criteria>
- ContentPageLayout component exists and is used by About, Privacy, Terms
- About page H1 is left-aligned (no text-center class in hero area)
- All 4 listing pages have clean white headers (no headerClassName props)
- TypeScript compiles, production build succeeds
</success_criteria>

<output>
After completion, create `.planning/quick/260331-rrz-fix-phase-9-5-verification-gaps-create-c/260331-rrz-SUMMARY.md`
</output>
