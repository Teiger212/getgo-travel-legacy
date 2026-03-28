---
phase: quick
plan: 260328-nze
type: execute
wave: 1
depends_on: []
files_modified:
  - src/sanity/schemas/blog-author.ts
  - src/sanity/schemas/blog-post.ts
  - src/sanity/schemas/blog-post-translation.ts
  - src/sanity/schemas/index.ts
  - sanity.config.ts
  - src/sanity/lib/queries.ts
  - src/sanity/lib/fetch.ts
  - src/sanity/types.ts
  - src/app/[locale]/(site)/blog/page.tsx
  - src/app/[locale]/(site)/blog/[slug]/page.tsx
  - src/lib/structured-data.ts
  - messages/en.json
  - messages/vi.json
  - messages/zh.json
  - messages/ko.json
  - messages/ja.json
autonomous: true
must_haves:
  truths:
    - "blogAuthor is a standalone document type in Sanity Studio with name, slug, photo, bio, credentials, socialLinks"
    - "blogPost is a language-agnostic parent document with slug, author ref, category, publishedAt, featured, relatedProducts, featuredImage"
    - "blogPostTranslation is a child document with language, title, excerpt, body, readTime, seo — referencing parent blogPost"
    - "Studio shows blogAuthor as flat list, blogPost as parent+child drill-down with language translations"
    - "GROQ queries use coalesce translation pattern matching cruises/tours"
    - "Blog list and detail pages render from new query shape"
    - "Article JSON-LD includes articleSection, inLanguage, and author sameAs from socialLinks"
    - "Blog category badges use i18n translation keys in all 5 locales"
  artifacts:
    - path: "src/sanity/schemas/blog-author.ts"
      provides: "blogAuthor document type schema"
    - path: "src/sanity/schemas/blog-post.ts"
      provides: "Rewritten blogPost parent document schema (no translatable fields)"
    - path: "src/sanity/schemas/blog-post-translation.ts"
      provides: "blogPostTranslation child document schema"
    - path: "src/sanity/lib/queries.ts"
      provides: "Rewritten BLOG_POSTS_QUERY, BLOG_POST_BY_SLUG_QUERY, BLOG_SLUGS_QUERY with coalesce pattern"
  key_links:
    - from: "src/sanity/schemas/blog-post.ts"
      to: "src/sanity/schemas/blog-author.ts"
      via: "reference field author -> blogAuthor"
      pattern: "to.*blogAuthor"
    - from: "src/sanity/schemas/blog-post-translation.ts"
      to: "src/sanity/schemas/blog-post.ts"
      via: "reference field blogPost -> blogPost"
      pattern: "to.*blogPost"
    - from: "src/sanity/lib/queries.ts"
      to: "src/sanity/schemas/blog-post-translation.ts"
      via: "coalesce subquery joining blogPostTranslation"
      pattern: "blogPostTranslation.*blogPost._ref"
    - from: "src/app/[locale]/(site)/blog/page.tsx"
      to: "src/sanity/lib/queries.ts"
      via: "BLOG_POSTS_QUERY import"
      pattern: "BLOG_POSTS_QUERY"
---

<objective>
Rewrite the blog schema from per-locale blogPost documents to the parent+child pattern used by cruises/tours/testimonials. Create a new blogAuthor document type. Update GROQ queries, blog pages, JSON-LD, translations, and types.

Purpose: Align blog with the established parent+child translation pattern so content editors manage one blog post with multiple language translations, and authors are standalone entities with EEAT-supporting fields.

Output: New blogAuthor schema, rewritten blogPost (parent), new blogPostTranslation (child), updated Studio structure, queries, pages, JSON-LD, and translations.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@CLAUDE.md
@src/sanity/schemas/cruise.ts (parent schema pattern reference)
@src/sanity/schemas/fields/language.ts (shared languageField)
@src/sanity/schemas/fields/seo.ts (shared seoFields)
@src/sanity/schemas/index.ts (schema registration)
@sanity.config.ts (Studio structure with parentChildStructure helper)
@src/sanity/lib/queries.ts (existing GROQ queries — cruise coalesce pattern is the template)
@src/sanity/lib/fetch.ts (cached blog functions to update)
@src/sanity/types.ts (type aliases to update)
@src/app/[locale]/(site)/blog/page.tsx (list page)
@src/app/[locale]/(site)/blog/[slug]/page.tsx (detail page)
@src/lib/structured-data.ts (Article JSON-LD)

<interfaces>
<!-- Shared fields the executor must use -->

From src/sanity/schemas/fields/language.ts:
```typescript
export const languageField = defineField({ name: "language", ... })
```

From src/sanity/schemas/fields/seo.ts:
```typescript
export const seoFields = defineField({ name: "seo", type: "object", group: "seo", fields: [metaTitle, metaDescription] })
```

From sanity.config.ts:
```typescript
// parentChildStructure(S, { parentType, parentTitle, icon, childType, childRefField })
// Already exists — just call it for blogPost + blogPostTranslation
```

From src/sanity/lib/queries.ts — coalesce pattern template:
```groq
...coalesce(
  *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { fields },
  *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { fields },
  { "name": internalName }
)
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create schemas and update Studio structure</name>
  <files>
    src/sanity/schemas/blog-author.ts
    src/sanity/schemas/blog-post.ts
    src/sanity/schemas/blog-post-translation.ts
    src/sanity/schemas/index.ts
    sanity.config.ts
  </files>
  <action>
A) Create `src/sanity/schemas/blog-author.ts` — NEW document type `blogAuthor`:
- `name` (string, required)
- `slug` (slug, source: "name", isUnique check scoped to `_type == "blogAuthor"` — same pattern as cruise.ts)
- `photo` (image, hotspot: true, with alt text field)
- `bio` (text, rows: 3)
- `credentials` (array of strings) — for EEAT signals like "10+ years in Vietnam tourism"
- `socialLinks` (array of objects) with fields:
  - `platform` (string, list: instagram, threads, facebook, tiktok, youtube, website)
  - `url` (url)
- `isContributor` (boolean, hidden: true, initialValue: true) — for filtering active authors
- Preview: name as title, bio as subtitle, photo as media

B) Rewrite `src/sanity/schemas/blog-post.ts` — parent document (language-agnostic):
- `internalName` (string, required, description: "For Studio identification only")
- `slug` (slug, source: "internalName", isUnique scoped to `_type == "blogPost"` — NO language filter since it's now language-agnostic)
- `author` (reference -> blogAuthor) — NOT teamMember anymore
- `category` (string, list with SLUG values as values):
  - { title: "Travel Tips", value: "travel-tips" }
  - { title: "Destination Guides", value: "destination-guides" }
  - { title: "Cruise Reviews", value: "cruise-reviews" }
  - { title: "Culture & History", value: "culture-history" }
  - { title: "Food & Drink", value: "food-drink" }
  - { title: "Planning & Logistics", value: "planning-logistics" }
- `publishedAt` (datetime)
- `featured` (boolean, initialValue: false)
- `relatedProducts` (array of references -> [tour, cruise])
- `featuredImage` (image, hotspot: true, with alt text field) — inline, NOT from shared media.ts (blog doesn't need gallery)
- Do NOT include: language, title, excerpt, body, readTime, seo (these move to translation)
- Preview: internalName as title, category as subtitle, featuredImage as media

C) Create `src/sanity/schemas/blog-post-translation.ts` — NEW child document `blogPostTranslation`:
- `blogPost` (reference -> blogPost, required)
- `language` (import and use shared `languageField` from `./fields/language`)
- `title` (string, required)
- `excerpt` (text, rows: 3)
- `body` (blockContent)
- `readTime` (string, description: 'e.g. "8 min read"')
- `seo` (import and use shared `seoFields` from `./fields/seo`) — note: seoFields uses `group: "seo"`, so add a "seo" group to the schema groups
- Preview: title as title, language?.toUpperCase() as subtitle

D) Register all three in `src/sanity/schemas/index.ts`:
- Import blogAuthor, blogPostTranslation
- blogPost import already exists (just rewritten)
- Add both new types to schemaTypes array

E) Update `sanity.config.ts` Studio structure:
- Remove blogPost from LOCALIZED_TYPES array (it's no longer per-locale)
- If LOCALIZED_TYPES becomes empty, remove the LOCALIZED_TYPES constant and its `.map()` in the structure builder entirely
- Add blogAuthor as a flat document list: `S.listItem().title("Author icon Authors").id("blogAuthor").child(S.documentTypeList("blogAuthor").title("Authors"))`
  Use a person/pen icon emoji like the others
- Add parentChildStructure call for blogPost: `parentChildStructure(S, { parentType: "blogPost", parentTitle: "Blog Posts", icon: "icon", childType: "blogPostTranslation", childRefField: "blogPost" })`
- Place Authors before Blog Posts in the list order

F) Run `pnpm typegen` to regenerate types from new schemas
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm typegen && pnpm exec tsc --noEmit 2>&1 | head -30</automated>
  </verify>
  <done>
- blogAuthor.ts, blog-post.ts (rewritten), blog-post-translation.ts exist with correct fields
- All three registered in index.ts
- sanity.config.ts shows blogAuthor flat list + blogPost parent-child drill-down
- LOCALIZED_TYPES no longer contains blogPost (removed or constant deleted if empty)
- typegen runs without errors
  </done>
</task>

<task type="auto">
  <name>Task 2: Rewrite GROQ queries, blog pages, fetch helpers, types, and JSON-LD</name>
  <files>
    src/sanity/lib/queries.ts
    src/sanity/lib/fetch.ts
    src/sanity/types.ts
    src/app/[locale]/(site)/blog/page.tsx
    src/app/[locale]/(site)/blog/[slug]/page.tsx
    src/lib/structured-data.ts
  </files>
  <action>
A) Rewrite GROQ queries in `src/sanity/lib/queries.ts`:

Update the blog section header comment to "Blog -- parent (blogPost) + child (blogPostTranslation)" (remove "still per-locale" comment).

BLOG_POSTS_QUERY (list):
```groq
*[_type == "blogPost"] | order(featured desc, publishedAt desc) {
  _id, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured,
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { title, excerpt, readTime },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { title, excerpt, readTime },
    { "title": internalName }
  )
}
```

BLOG_POST_BY_SLUG_QUERY (detail):
```groq
*[_type == "blogPost" && slug.current == $slug][0] {
  _id, _updatedAt, "slug": slug.current, featuredImage, "featuredImageLqip": featuredImage.asset->metadata.lqip,
  publishedAt, category, featured,
  relatedProducts[]->{ _type, "slug": slug.current, mainImage, "lqip": mainImage.asset->metadata.lqip,
    ...coalesce(
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == $language][0] { name, description },
      *[_type == "cruiseTranslation" && cruise._ref == ^._id && language == "en"][0] { name, description },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { name, description },
      *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { name, description },
      { "name": internalName }
    )
  },
  "author": author->{
    name, "slug": slug.current, photo, "photoLqip": photo.asset->metadata.lqip,
    bio, credentials,
    "sameAs": socialLinks[].url
  },
  ...coalesce(
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == $language][0] { title, excerpt, body, readTime, seo },
    *[_type == "blogPostTranslation" && blogPost._ref == ^._id && language == "en"][0] { title, excerpt, body, readTime, seo },
    { "title": internalName }
  )
}
```

BLOG_SLUGS_QUERY (simplified — no language filter):
```groq
*[_type == "blogPost"] { "slug": slug.current, _updatedAt }
```

B) Update `src/sanity/types.ts`:
- SanityBlogPost now uses the coalesce union pattern (same as SanityCruise):
  `export type SanityBlogPost = Extract<NonNullable<BLOG_POST_BY_SLUG_QUERY_RESULT>, { title: unknown }>`
- Import BLOG_POST_BY_SLUG_QUERY_RESULT from types.generated (add to existing import)

C) Update `src/sanity/lib/fetch.ts`:
- getCachedBlogPost and getCachedBlogPostMeta: no functional change needed (they already pass `language` as param and use BLOG_POST_BY_SLUG_QUERY), but verify the type still works after SanityBlogPost changes. The `params: { slug, language: locale }` stays the same since the GROQ query still uses `$language`.

D) Update `src/app/[locale]/(site)/blog/page.tsx`:
- The query no longer filters by language (coalesce handles it) — sanityFetch call stays the same
- Author data now comes directly from blogAuthor (not teamMember), accessed as `post.author?.name`
- Category is now a slug value (e.g. "travel-tips") — display using `t(`categories.${post.category}`)` from the "blog" namespace (translation keys added in Task 3)
- If category key lookup fails, fall back to capitalizing the slug: `post.category?.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase())`
- Author name rendering: add below the date/readTime line if `post.author?.name` exists

E) Update `src/app/[locale]/(site)/blog/[slug]/page.tsx`:
- generateStaticParams: BLOG_SLUGS_QUERY no longer returns `language`, just slug + _updatedAt. The unique slug dedup already works. Keep locale cross-product (locales.flatMap).
- Author is now from blogAuthor directly (post.author has name, bio, photo, photoLqip, sameAs, credentials). Remove the `"name" in post.author` type narrowing — the type is now straightforward.
- Remove hardcoded fallback values for author name/bio (let the data speak or show nothing)
- Category display: use `t(`categories.${post.category}`)` with slug fallback
- Pass `authorSameAs: post.author?.sameAs` and `articleSection: post.category` to generateArticleJsonLd

F) Update `src/lib/structured-data.ts` — generateArticleJsonLd:
- Add optional `articleSection?: string` param — maps to schema.org articleSection
- Add optional `authorSameAs?: string[]` param — adds sameAs array to author Person
- These are already accepted as `inLanguage` from LOCALE_TO_BCP47 (existing)
- In the author object: if authorSameAs provided, add `sameAs: authorSameAs`
- In the return: if articleSection provided, add `articleSection`

G) Run `pnpm typegen` to regenerate types after query changes
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm typegen && pnpm exec tsc --noEmit 2>&1 | tail -5</automated>
  </verify>
  <done>
- BLOG_POSTS_QUERY uses coalesce pattern with blogPostTranslation, author dereferences blogAuthor with sameAs
- BLOG_POST_BY_SLUG_QUERY fetches full translation fields + author with bio/credentials/sameAs + relatedProducts
- BLOG_SLUGS_QUERY is simplified (no language field)
- SanityBlogPost type alias uses Extract pattern for coalesce union
- Blog list page renders category via i18n key, shows author name
- Blog detail page uses blogAuthor data directly, passes articleSection and authorSameAs to JSON-LD
- generateArticleJsonLd supports articleSection and authorSameAs params
- TypeScript compiles cleanly
  </done>
</task>

<task type="auto">
  <name>Task 3: Add category translations to all 5 locales and final verification</name>
  <files>
    messages/en.json
    messages/vi.json
    messages/zh.json
    messages/ko.json
    messages/ja.json
  </files>
  <action>
Add blog category display names under the existing "blog" namespace in all 5 locale files. Add a "categories" sub-object:

en.json:
```json
"categories": {
  "travel-tips": "Travel Tips",
  "destination-guides": "Destination Guides",
  "cruise-reviews": "Cruise Reviews",
  "culture-history": "Culture & History",
  "food-drink": "Food & Drink",
  "planning-logistics": "Planning & Logistics"
}
```

vi.json:
```json
"categories": {
  "travel-tips": "Meo Du Lich",
  "destination-guides": "Huong Dan Diem Den",
  "cruise-reviews": "Danh Gia Du Thuyen",
  "culture-history": "Van Hoa & Lich Su",
  "food-drink": "Am Thuc",
  "planning-logistics": "Lap Ke Hoach"
}
```
(Use proper Vietnamese diacritics: "Meo Du Lich" -> "Meo Du Lich" etc. — the executor should use proper diacritics like "Mẹo Du Lịch", "Hướng Dẫn Điểm Đến", "Đánh Giá Du Thuyền", "Văn Hóa & Lịch Sử", "Ẩm Thực", "Lập Kế Hoạch")

zh.json:
```json
"categories": {
  "travel-tips": "旅行贴士",
  "destination-guides": "目的地指南",
  "cruise-reviews": "游轮评测",
  "culture-history": "文化与历史",
  "food-drink": "美食",
  "planning-logistics": "行程规划"
}
```

ko.json:
```json
"categories": {
  "travel-tips": "여행 팁",
  "destination-guides": "여행지 가이드",
  "cruise-reviews": "크루즈 리뷰",
  "culture-history": "문화와 역사",
  "food-drink": "음식",
  "planning-logistics": "여행 계획"
}
```

ja.json:
```json
"categories": {
  "travel-tips": "旅行のヒント",
  "destination-guides": "目的地ガイド",
  "cruise-reviews": "クルーズレビュー",
  "culture-history": "文化と歴史",
  "food-drink": "グルメ",
  "planning-logistics": "旅行計画"
}
```

Also add an "authorLabel" key under "blogDetail" namespace for the detail page author byline:
- en: "Written by"
- vi: "Viết bởi"
- zh: "作者"
- ko: "작성자"
- ja: "著者"

After translations, run final verification:
- `pnpm typegen`
- `pnpm exec tsc --noEmit`
- `pnpm build` (full build to catch any SSG/ISR issues)

If pnpm build fails due to the known `scripts/scrape-sources.ts` Zod v4 issue (noted in STATE.md continuity notes), that is a pre-existing issue — not caused by this change. Note it but don't fix it.
  </action>
  <verify>
    <automated>cd /Users/eyal/Dev/getgo-travel && pnpm exec tsc --noEmit && echo "TypeScript OK"</automated>
  </verify>
  <done>
- All 5 locale files have blog.categories with 6 category translations
- All 5 locale files have blogDetail.authorLabel
- TypeScript compiles cleanly
- No regressions in existing functionality
  </done>
</task>

</tasks>

<verification>
1. `pnpm typegen` succeeds — Sanity type generation works with new schemas
2. `pnpm exec tsc --noEmit` passes — no type errors
3. Sanity Studio loads at /studio and shows:
   - Authors as flat document list
   - Blog Posts with parent+child drill-down (same as Cruises/Tours)
   - blogPost no longer appears in LOCALIZED_TYPES per-locale grouping
4. Blog list page (`/blog`) renders posts from new query shape with category badges using i18n keys
5. Blog detail page (`/blog/[slug]`) renders author from blogAuthor with credentials
6. Article JSON-LD includes articleSection and author sameAs when available
</verification>

<success_criteria>
- Blog schema follows the same parent+child pattern as cruises, tours, team members, and testimonials
- blogAuthor is a standalone document type with EEAT-supporting fields (credentials, socialLinks)
- Category values are slug-based with i18n display names in all 5 locales
- Zero TypeScript errors
- No functional regression in blog pages (0 blog posts currently exist, so empty state still shows)
</success_criteria>

<output>
After completion, create `.planning/quick/260328-nze-blog-schema-rewrite-blogauthor-parent-ch/260328-nze-SUMMARY.md`
</output>
