import { Compass, Ship, Star } from "lucide-react"
import { Link } from "@/i18n/navigation"

interface ShortcutProps {
  t: (key: string) => string
}

export function DecisionShortcuts({ t }: ShortcutProps) {
  const shortcuts = [
    {
      title: t("shortcuts.bestCruises"),
      description: t("shortcuts.bestCruisesDesc"),
      href: "/cruises",
      icon: <Ship className="size-6 text-teal-600" />,
      color: "bg-teal-50",
    },
    {
      title: t("shortcuts.allTours"),
      description: t("shortcuts.allToursDesc"),
      href: "/tours",
      icon: <Compass className="size-6 text-blue-600" />,
      color: "bg-blue-50",
    },
    {
      title: t("shortcuts.topPicks"),
      description: t("shortcuts.topPicksDesc"),
      href: "/explore",
      icon: <Star className="size-6 text-amber-500" />,
      color: "bg-amber-50",
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-12">
      {shortcuts.map((shortcut) => (
        <Link
          key={shortcut.title}
          href={shortcut.href}
          className={`flex items-start p-4 rounded-xl border border-transparent hover:border-neutral-200 transition-all ${shortcut.color}`}
        >
          <div className="mr-4 mt-1">{shortcut.icon}</div>
          <div>
            <h3 className="font-semibold text-neutral-900">{shortcut.title}</h3>
            <p className="text-sm text-neutral-600 mt-0.5">{shortcut.description}</p>
            <span className="text-xs font-bold text-teal-700 mt-2 inline-block uppercase tracking-wider">
              {t("shortcuts.viewBestOptions")}
            </span>
          </div>
        </Link>
      ))}
    </div>
  )
}
