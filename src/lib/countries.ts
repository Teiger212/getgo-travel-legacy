// Curated list of countries; mostly tourist-source countries for Vietnam-bound
// trips, plus a few extras. Sorted alphabetically by display name — most
// walk-in customers are foreign tourists, so no special treatment for VN.
// flag: emoji rendered by the OS (no image asset).
// dial: international dial code without the leading "+".

export interface Country {
  iso: string
  name: string
  flag: string
  dial: string
}

export const COUNTRIES: Country[] = [
  { iso: "AU", name: "Australia", flag: "🇦🇺", dial: "61" },
  { iso: "AT", name: "Austria", flag: "🇦🇹", dial: "43" },
  { iso: "BE", name: "Belgium", flag: "🇧🇪", dial: "32" },
  { iso: "BR", name: "Brazil", flag: "🇧🇷", dial: "55" },
  { iso: "KH", name: "Cambodia", flag: "🇰🇭", dial: "855" },
  { iso: "CA", name: "Canada", flag: "🇨🇦", dial: "1" },
  { iso: "CN", name: "China", flag: "🇨🇳", dial: "86" },
  { iso: "DK", name: "Denmark", flag: "🇩🇰", dial: "45" },
  { iso: "FI", name: "Finland", flag: "🇫🇮", dial: "358" },
  { iso: "FR", name: "France", flag: "🇫🇷", dial: "33" },
  { iso: "DE", name: "Germany", flag: "🇩🇪", dial: "49" },
  { iso: "HK", name: "Hong Kong", flag: "🇭🇰", dial: "852" },
  { iso: "IN", name: "India", flag: "🇮🇳", dial: "91" },
  { iso: "ID", name: "Indonesia", flag: "🇮🇩", dial: "62" },
  { iso: "IE", name: "Ireland", flag: "🇮🇪", dial: "353" },
  { iso: "IL", name: "Israel", flag: "🇮🇱", dial: "972" },
  { iso: "IT", name: "Italy", flag: "🇮🇹", dial: "39" },
  { iso: "JP", name: "Japan", flag: "🇯🇵", dial: "81" },
  { iso: "KR", name: "Korea, South", flag: "🇰🇷", dial: "82" },
  { iso: "LA", name: "Laos", flag: "🇱🇦", dial: "856" },
  { iso: "MY", name: "Malaysia", flag: "🇲🇾", dial: "60" },
  { iso: "MX", name: "Mexico", flag: "🇲🇽", dial: "52" },
  { iso: "NL", name: "Netherlands", flag: "🇳🇱", dial: "31" },
  { iso: "NZ", name: "New Zealand", flag: "🇳🇿", dial: "64" },
  { iso: "NO", name: "Norway", flag: "🇳🇴", dial: "47" },
  { iso: "PH", name: "Philippines", flag: "🇵🇭", dial: "63" },
  { iso: "PL", name: "Poland", flag: "🇵🇱", dial: "48" },
  { iso: "PT", name: "Portugal", flag: "🇵🇹", dial: "351" },
  { iso: "RU", name: "Russia", flag: "🇷🇺", dial: "7" },
  { iso: "SA", name: "Saudi Arabia", flag: "🇸🇦", dial: "966" },
  { iso: "SG", name: "Singapore", flag: "🇸🇬", dial: "65" },
  { iso: "ZA", name: "South Africa", flag: "🇿🇦", dial: "27" },
  { iso: "ES", name: "Spain", flag: "🇪🇸", dial: "34" },
  { iso: "SE", name: "Sweden", flag: "🇸🇪", dial: "46" },
  { iso: "CH", name: "Switzerland", flag: "🇨🇭", dial: "41" },
  { iso: "TW", name: "Taiwan", flag: "🇹🇼", dial: "886" },
  { iso: "TH", name: "Thailand", flag: "🇹🇭", dial: "66" },
  { iso: "TR", name: "Turkey", flag: "🇹🇷", dial: "90" },
  { iso: "AE", name: "United Arab Emirates", flag: "🇦🇪", dial: "971" },
  { iso: "GB", name: "United Kingdom", flag: "🇬🇧", dial: "44" },
  { iso: "US", name: "United States", flag: "🇺🇸", dial: "1" },
  { iso: "VN", name: "Vietnam", flag: "🇻🇳", dial: "84" },
]

export const DEFAULT_COUNTRY_ISO = "VN"

export function findCountryByIso(iso: string): Country | undefined {
  return COUNTRIES.find((c) => c.iso === iso)
}

export function findCountryByDial(dial: string): Country | undefined {
  return COUNTRIES.find((c) => c.dial === dial)
}
