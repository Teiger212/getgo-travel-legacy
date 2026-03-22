import { routing } from "@/i18n/routing"
import { BASE_URL } from "@/lib/constants"

export function getAlternateLanguages(path: string) {
  const languages: Record<string, string> = {}
  for (const locale of routing.locales) {
    if (locale === routing.defaultLocale) {
      languages[locale] = `${BASE_URL}${path}`
    } else {
      languages[locale] = `${BASE_URL}/${locale}${path}`
    }
  }
  languages["x-default"] = `${BASE_URL}${path}`
  return languages
}
