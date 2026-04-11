/**
 * Canonical editorial-claim badge values for cruise and tour products.
 *
 * Single-select on the parent doc. Language-agnostic IDs; display strings
 * come from the `badge.*` i18n namespace in `messages/{locale}.json`. Adding
 * or removing values from this list requires a migration, so add carefully.
 *
 * See `docs/PMF-GTM-STRATEGY.md` Section 2.5.1 for the three-signal editorial
 * model — badge is ONE of three orthogonal signals (bestFor, badge, isFeatured),
 * each doing a different job. Badge answers "what's specifically notable about
 * this product?" with a factually-verifiable claim.
 */
export const BADGE_OPTIONS = [
  { title: "Best Seller", value: "bestSeller" },
  { title: "Top Rated", value: "topRated" },
  { title: "New Arrival", value: "newArrival" },
  { title: "Limited Time", value: "limitedTime" },
  { title: "Family Owned", value: "familyOwned" },
  { title: "Small Group", value: "smallGroup" },
  { title: "Authentic Experience", value: "authenticExperience" },
  { title: "Eco Friendly", value: "ecoFriendly" },
]
