---
phase: quick
plan: 260328-nze
subsystem: blog-schema
tags: [sanity, schema, blog, parent-child, i18n, json-ld]
dependency_graph:
  requires: []
  provides: [blog-parent-child-schema, blogAuthor-document-type, blogPostTranslation-document-type]
  affects: [blog-list-page, blog-detail-page, structured-data, sanity-studio]
tech_stack:
  added: []
  patterns: [parent-child-translation, coalesce-groq, Extract-union-type]
key_files:
  created:
    - src/sanity/schemas/blog-author.ts
    - src/sanity/schemas/blog-post-translation.ts
  modified:
    - src/sanity/schemas/blog-post.ts
    - src/sanity/schemas/index.ts
    - sanity.config.ts
    - src/sanity/lib/queries.ts
    - src/sanity/types.ts
    - src/sanity/types.generated.ts
    - src/app/[locale]/(site)/blog/page.tsx
    - src/app/[locale]/(site)/blog/[slug]/page.tsx
    - src/lib/structured-data.ts
    - messages/en.json
    - messages/vi.json
    - messages/zh.json
    - messages/ko.json
    - messages/ja.json
decisions:
  - "blogAuthor is standalone document with credentials[] for EEAT signals and socialLinks[] for schema.org sameAs"
  - "blogPost.slug isUnique scoped to _type == blogPost only (no language filter — parent is language-agnostic)"
  - "SanityBlogPost uses Extract<..., { seo: unknown }> to get the full translation branch (the fallback branch lacks seo)"
  - "SanityBlogPostListItem uses Extract<..., { readTime: unknown }> for the list page type"
  - "blogDetail.categories mirrors blog.categories — both namespaces need access to category labels"
  - "LOCALIZED_TYPES constant removed entirely (blogPost was its only entry)"
metrics:
  duration: "~35 minutes"
  completed: "2026-03-28T10:27:48Z"
  tasks_completed: 3
  files_changed: 15
---

# Quick Task 260328-nze: Blog Schema Rewrite — blogAuthor + Parent/Child Pattern

**One-liner:** Migrated blog from per-locale blogPost documents to parent+child pattern with standalone blogAuthor (EEAT credentials, socialLinks), category slug values with 5-locale translations, and Article JSON-LD with articleSection and author sameAs.

## What Was Done

### Task 1: Schemas and Studio Structure

Created `blogAuthor` document type with `name`, `slug`, `photo`, `bio`, `credentials` (array of strings for EEAT signals), `socialLinks` (platform + URL pairs for instagram/threads/facebook/tiktok/youtube/website), and `isContributor` (hidden boolean).

Rewrote `blogPost` as a language-agnostic parent document with `internalName`, `slug`, `author` reference to blogAuthor, `category` (6 slug-based values), `publishedAt`, `featured`, `relatedProducts` (references to tour/cruise), and `featuredImage`.

Created `blogPostTranslation` child document with `blogPost` reference, `language` (from shared `languageField`), `title`, `excerpt`, `body`, `readTime`, and `seo` (from shared `seoFields`). Uses groups to put seo in its own tab.

Registered all three in `schemas/index.ts`. Removed `LOCALIZED_TYPES` constant from `sanity.config.ts` (blogPost was its only entry) and added Authors flat list + Blog Posts parent-child drill-down before Cruises in the Studio structure.

Commits: `1aac86c`

### Task 2: GROQ Queries, Pages, Types, JSON-LD

Rewrote all three blog GROQ queries:
- `BLOG_POSTS_QUERY`: coalesce pattern with blogPostTranslation, author dereferences blogAuthor with sameAs array
- `BLOG_POST_BY_SLUG_QUERY`: full translation fields + relatedProducts (with nested cruise/tour coalesce) + author with bio/credentials/sameAs
- `BLOG_SLUGS_QUERY`: simplified to just slug + _updatedAt (no language field)

Updated `SanityBlogPost` to `Extract<NonNullable<BLOG_POST_BY_SLUG_QUERY_RESULT>, { seo: unknown }>` (the two union branches differ only in presence of `seo`). Added `SanityBlogPostListItem` for the list page.

Updated blog list page to use `SanityBlogPostListItem[]`, category labels via `t('categories.${category}')` with slug-to-title fallback, and author name display.

Updated blog detail page to use `SanityBlogPost` directly (no `"name" in post.author` narrowing needed), render credentials as styled tags, removed hardcoded fallback author/category values, passes `articleSection` and `authorSameAs` to JSON-LD.

Added `articleSection?` and `authorSameAs?` to `generateArticleJsonLd` — adds schema.org `articleSection` to Article and `sameAs` array to Person author.

Commits: `2ec85a3`

### Task 3: Category Translations

Added `blog.categories` and `blogDetail.categories` sub-objects (6 keys each) plus `blogDetail.authorLabel` to all 5 locale files:
- en: Travel Tips, Destination Guides, Cruise Reviews, Culture & History, Food & Drink, Planning & Logistics
- vi: Mẹo Du Lịch, Hướng Dẫn Điểm Đến, Đánh Giá Du Thuyền, Văn Hóa & Lịch Sử, Ẩm Thực, Lập Kế Hoạch
- zh: 旅行贴士, 目的地指南, 游轮评测, 文化与历史, 美食, 行程规划
- ko: 여행 팁, 여행지 가이드, 크루즈 리뷰, 문화와 역사, 음식, 여행 계획
- ja: 旅行のヒント, 目的地ガイド, クルーズレビュー, 文化と歴史, グルメ, 旅行計画

Commits: `78d97c9`

## Commits

| Task | Hash | Description |
|------|------|-------------|
| Task 1 | `1aac86c` | Create blogAuthor schema, rewrite blogPost as parent, add blogPostTranslation child |
| Task 2 | `2ec85a3` | Rewrite GROQ queries, blog pages, types, and JSON-LD |
| Task 3 | `78d97c9` | Add blog category translations and authorLabel to all 5 locales |

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — blog pages render empty state correctly when no posts exist (0 blog posts currently). Category labels have proper i18n translations. No hardcoded placeholder data flows to UI.

## Self-Check: PASSED
