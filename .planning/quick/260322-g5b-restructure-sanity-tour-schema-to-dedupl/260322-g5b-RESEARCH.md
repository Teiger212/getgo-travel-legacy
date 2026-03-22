# Research: Restructure Sanity Tour Schema to Parent+Child

## 1. Parent+Child Schema Pattern in Sanity v3

**How it works:** Define two document types — `tour` (parent, structural) and `tourTranslation` (child, locale-specific). The child has a `reference` field pointing to the parent.

**Parent schema (`tour`):**
- Holds: `slug`, `region`, `destinations`, `countries`, `tourType`, `durationDays`, `price`, `rating`, `reviewCount`, `featured`, `groupSize`, `mainImage`, `gallery`
- No `language` field — this is language-independent
- Slug uniqueness validation simplifies: just check `_type == "tour"` (no language scoping needed)
- Preview: show name from slug or a `displayName` field (see gotcha below)

**Child schema (`tourTranslation`):**
- Holds: `language`, `name`, `description`, `highlights`, `includes`, `excludes`, `itinerary`, `duration` (formatted string), `badge`, `priceNote`, `seo`
- Reference field: `defineField({ name: 'tour', type: 'reference', to: [{ type: 'tour' }], validation: r => r.required() })`
- Preview: dereference parent for subtitle — `select: { title: 'name', lang: 'language', tourSlug: 'tour.slug.current' }`

**Gotchas:**
- **Parent has no `name` field** — it moves to translations. For Studio preview of the parent doc, use `slug.current` as the title, or add a non-translatable `internalName` field (recommended — makes Studio browsing much easier).
- **Slug lives on parent only.** The current slug uniqueness check filters by language — remove that. New check: unique across all `_type == "tour"` docs.
- **Reference integrity:** Sanity v3 does not enforce cascading deletes. Deleting a parent tour leaves orphaned translations. Use Studio's "Inspect references" or a custom action to warn.
- **`_id` convention from CONTEXT.md:** parent `tour-{slug}`, child `tour-{slug}-{locale}`. Using deterministic IDs is good — enables `createOrReplace` in migration and makes debugging easy. Note: custom IDs cannot start with `drafts.` or `_`.

## 2. GROQ Join Patterns

**Two approaches compared:**

### A. Query from child, dereference parent (recommended)
```groq
// Get tour by slug for a specific locale
*[_type == "tourTranslation" && language == $language && tour->slug.current == $slug][0] {
  // Translation fields
  name, description, highlights, includes, excludes, itinerary, duration, badge, priceNote, seo,
  // Dereference parent structural fields
  "slug": tour->slug.current,
  "mainImage": tour->mainImage,
  "lqip": tour->mainImage.asset->metadata.lqip,
  "gallery": tour->gallery[]{ ..., "lqip": asset->metadata.lqip },
  "region": tour->region,
  "destinations": tour->destinations,
  "countries": tour->countries,
  "tourType": tour->tourType,
  "durationDays": tour->durationDays,
  "price": tour->price,
  "rating": tour->rating,
  "reviewCount": tour->reviewCount,
  "featured": tour->featured,
  "groupSize": tour->groupSize
}
```

**Pros:** Single query returns a flat object matching current frontend shape. Filtering by language is direct.
**Cons:** `tour->slug.current == $slug` requires a join — not indexed by default. See performance note below.

### B. Query from parent, expand children
```groq
*[_type == "tour" && slug.current == $slug][0] {
  ...,
  "translation": *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] {
    name, description, highlights, includes, excludes, itinerary, duration, badge, priceNote, seo
  }
}
```

**Pros:** Slug filter is direct on the indexed `slug.current` field. No dereference cost.
**Cons:** Returns nested shape — frontend code needs `{ ...tour, ...tour.translation }` spread. Slightly more boilerplate.

### Recommendation: Approach B (query from parent)
- Slug-based lookups are the primary access pattern. Querying parent by slug is direct and fast.
- The subquery to find the matching translation uses `tour._ref == ^._id` which is efficient (reference lookups are indexed in Sanity).
- Frontend can flatten with a simple spread. Define a helper if needed.

**For list queries (tours page, featured tours):**
```groq
*[_type == "tour" && featured == true] | order(name asc) [0...3] {
  slug, mainImage, "lqip": mainImage.asset->metadata.lqip, durationDays, price, rating, reviewCount, region, destinations, countries,
  "translation": *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] {
    name, description, duration, badge
  }
}
```

**Performance note:** Subqueries inside array results (N+1 pattern) can be slow at scale. With ~20-50 tours this is fine. If it becomes a problem, consider denormalizing the English name onto the parent for sorting/fallback.

**Fallback strategy:** For missing translations, add `coalesce()`:
```groq
"translation": coalesce(
  *[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] { ... },
  *[_type == "tourTranslation" && tour._ref == ^._id && language == "en"][0] { ... }
)
```

## 3. Migration Mechanics

**Script approach:** Use the existing `next-sanity` client (or `@sanity/client` directly) with the Sanity mutations API.

**Transaction batching:**
- Sanity transactions can hold up to **200 mutations** per batch. With ~10 tours x 5 locales = 10 creates (parents) + 50 creates (children) + 50 deletes (originals) = 110 mutations. Fits in one transaction.
- Use `client.transaction()` — atomic: all succeed or all fail. Perfect for this size.

**`createOrReplace` vs `create` + `delete`:**
- Use `createOrReplace` for both parent and child docs (with deterministic `_id`s like `tour-{slug}` and `tour-{slug}-{locale}`). This makes the script idempotent — safe to re-run.
- Delete original docs in the same transaction: `transaction.delete(originalDocId)`.
- Order within transaction: creates before deletes (Sanity processes mutations in order).

**Preserving data integrity:**
- Extract shared fields from the EN document as source of truth (per CONTEXT.md decision).
- Log conflicts where structural fields differ across locales before overwriting.
- The `_createdAt` timestamp won't be preserved (new docs get new timestamps). If this matters, store original creation date in a custom field.

**Backup:**
```bash
npx sanity dataset export production backup-pre-migration-260322.tar.gz
```
Run this before migration. Restore with `npx sanity dataset import` if needed.

**Script skeleton:**
```ts
import { createClient } from '@sanity/client'

const client = createClient({ projectId, dataset, token, apiVersion: '2024-01-01', useCdn: false })

// 1. Fetch all current tour docs grouped by slug
const allTours = await client.fetch(`*[_type == "tour"] { _id, slug, language, ... }`)
const bySlug = groupBy(allTours, t => t.slug.current)

// 2. Build mutations
const tx = client.transaction()
for (const [slug, localeDocs] of Object.entries(bySlug)) {
  const enDoc = localeDocs.find(d => d.language === 'en') || localeDocs[0]

  // Create parent
  tx.createOrReplace({ _id: `tour-${slug}`, _type: 'tour', slug: enDoc.slug, region: enDoc.region, ... })

  // Create translations
  for (const doc of localeDocs) {
    tx.createOrReplace({
      _id: `tour-${slug}-${doc.language}`,
      _type: 'tourTranslation',
      tour: { _type: 'reference', _ref: `tour-${slug}` },
      language: doc.language,
      name: doc.name, description: doc.description, ...
    })
    tx.delete(doc._id)  // Remove original
  }
}

// 3. Commit
await tx.commit()
```

## 4. Studio Structure Impact

**New structure in `sanity.config.ts`:**

Remove `tour` from `LOCALIZED_TYPES`. Add two new sections:

1. **Tours (parent)** — a flat document list filtered by `_type == "tour"`. No language subfolders. Shows all tours with their `internalName` or `slug`.

2. **Tour Translations** — keep the language-subfolder pattern but filter by `_type == "tourTranslation"`. Each subfolder shows translations for that language.

Alternatively (better UX): Show tours as a flat list. When you click a tour, show a child list of its translations. This requires a custom structure:

```ts
S.listItem()
  .title('Tours')
  .child(
    S.documentTypeList('tour')
      .title('Tours')
      .child((tourId) =>
        S.list()
          .title('Translations')
          .items([
            S.listItem().title('Tour Details').child(S.document().schemaType('tour').documentId(tourId)),
            S.divider(),
            ...LANGUAGES.map(lang =>
              S.listItem()
                .title(lang.title)
                .child(
                  S.documentList()
                    .title(`Translation — ${lang.title}`)
                    .schemaType('tourTranslation')
                    .filter('_type == "tourTranslation" && tour._ref == $tourId && language == $language')
                    .params({ tourId, language: lang.id })
                )
            )
          ])
      )
  )
```

**Note:** The `@sanity/document-internationalization` plugin is deferred to a separate task (per CONTEXT.md). The manual structure above is the interim solution.

## 5. Pitfalls

1. **Orphaned translations.** Deleting a parent tour does not cascade-delete its translations. Add a custom document action or post-delete hook, or document the process ("always delete translations first").

2. **Draft/published state divergence.** Sanity stores drafts as `drafts.tour-{slug}`. When using deterministic IDs with `createOrReplace`, make sure to handle the drafts prefix. The migration script should target published docs only (no `drafts.` prefix). Editors may have unpublished drafts of old tour docs — check for `drafts.*` docs and either migrate or discard them.

3. **Broken references in other document types.** If any other schema references `_type == "tour"` by `_id`, those references will break when originals are deleted. Grep the codebase for `reference` fields pointing to `tour`. Currently the tour schema has no inbound references from other types, but verify before running migration.

4. **Frontend shape change.** Current queries return flat objects. Approach B returns nested `{ ...structuralFields, translation: { ...localeFields } }`. Either flatten in the query (verbose but no frontend change) or update all consumers. Flattening in GROQ is cleaner:
   ```groq
   *[_type == "tour" && slug.current == $slug][0] {
     "slug": slug.current, region, price, ...,
     ...*[_type == "tourTranslation" && tour._ref == ^._id && language == $language][0] {
       name, description, duration, badge, ...
     }
   }
   ```
   The `...` spread operator in GROQ merges the subquery result into the parent object. This preserves the current flat shape with zero frontend changes.

5. **`generateStaticParams` needs updating.** Currently uses `TOUR_SLUGS_QUERY` which fetches all tour docs (5 per slug). After migration, slugs come only from parent docs — simpler and returns unique slugs without dedup.

6. **Image references are stable.** Sanity image assets are separate documents. Moving `mainImage` and `gallery` fields from old docs to the new parent doc preserves the `asset._ref` — no re-upload needed.

7. **Transaction size.** At current scale (~50 tour docs), everything fits in one transaction. If tours grow past ~60 (300+ mutations with creates + deletes), split into batches of 200 mutations each.
