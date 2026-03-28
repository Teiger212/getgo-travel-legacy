export function getBestForLabels(t: (key: string) => string): Record<string, string> {
  return {
    couples: t("bestFor_couples"),
    families: t("bestFor_families"),
    solo: t("bestFor_solo"),
    groups: t("bestFor_groups"),
    adventure: t("bestFor_adventure"),
    luxury: t("bestFor_luxury"),
    honeymoon: t("bestFor_honeymoon"),
    photography: t("bestFor_photography"),
    culture: t("bestFor_culture"),
    budget: t("bestFor_budget"),
  }
}
