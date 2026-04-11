import { Compass, Map as MapIcon, Ship } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { Link } from "@/i18n/navigation"

/**
 * Three big-bucket decision shortcuts for the homepage hero-adjacent slot.
 *
 * Users landing on the homepage face a catalogue with no obvious path — this
 * section gives three clear paths ("I want a cruise", "I want a guided tour",
 * "I want to browse by region") before they hit the product grids.
 *
 * Async server component — uses `getTranslations` from `next-intl/server` so
 * it stays on the server and doesn't add a client hydration boundary for
 * what's essentially static content.
 */
export async function DecisionShortcuts() {
  const t = await getTranslations("decisionShortcuts")

  const shortcuts = [
    {
      key: "cruises",
      href: "/cruises" as const,
      icon: <Ship className="size-6 text-emerald-bay" />,
      accent: "bg-emerald-bay/5 hover:border-emerald-bay/30",
    },
    {
      key: "tours",
      href: "/tours" as const,
      icon: <Compass className="size-6 text-golden-hour" />,
      accent: "bg-golden-hour/5 hover:border-golden-hour/30",
    },
    {
      key: "explore",
      href: "/explore" as const,
      icon: <MapIcon className="size-6 text-midnight-karst" />,
      accent: "bg-warm-sand/50 hover:border-midnight-karst/30",
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {shortcuts.map((s) => (
          <Link
            key={s.key}
            href={s.href}
            className={`flex items-start gap-4 rounded-xl border border-transparent p-5 transition-all ${s.accent}`}
          >
            <div className="mt-1 shrink-0">{s.icon}</div>
            <div className="flex flex-col">
              <h3 className="font-semibold text-foreground">{t(`${s.key}.title`)}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{t(`${s.key}.description`)}</p>
              <span className="mt-2 text-xs font-bold uppercase tracking-wider text-emerald-bay">
                {t("cta")}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
