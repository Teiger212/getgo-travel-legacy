
## Pre-existing test failure: homepage has JSON-LD structured data

- **File:** e2e/seo.spec.ts line 73
- **Issue:** Test checks `parsed["@type"]` at root but homepage JSON-LD uses `@graph` wrapper pattern. `@type` is inside `@graph` array items, not at root level.
- **Status:** Pre-existing failure, not caused by 08-03 changes
- **Fix:** Update test to check `parsed["@graph"]` array for `@type` keys instead of root level
