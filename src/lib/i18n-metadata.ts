import { routing } from "@/i18n/routing"

const BASE_URL = "https://getgotravel.com.vn"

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
