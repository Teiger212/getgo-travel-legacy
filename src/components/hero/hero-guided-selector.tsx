"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

type Step = 0 | 1 | 2
type TripLength = "short" | "medium" | "long"
type Budget = "budget" | "mid" | "luxury"
type Group = "solo" | "couple" | "family" | "group"

interface QuestionDef<T extends string> {
  key: string
  options: readonly T[]
}

const QUESTIONS: [QuestionDef<TripLength>, QuestionDef<Budget>, QuestionDef<Group>] = [
  { key: "tripLength", options: ["short", "medium", "long"] },
  { key: "budget", options: ["budget", "mid", "luxury"] },
  { key: "group", options: ["solo", "couple", "family", "group"] },
]

const BUDGET_TO_PRICE: Record<Budget, string> = {
  budget: "under100",
  mid: "100to300",
  luxury: "300plus",
}

const GROUP_TO_BEST_FOR: Record<Group, string> = {
  solo: "solo",
  couple: "couples",
  family: "families",
  group: "groups",
}

export function HeroGuidedSelector({ className }: { className?: string }) {
  const t = useTranslations("guidedSelector")
  const router = useRouter()

  const [step, setStep] = useState<Step>(0)
  const [length, setLength] = useState<TripLength | null>(null)
  const [budget, setBudget] = useState<Budget | null>(null)
  const [, setGroup] = useState<Group | null>(null)
  const [navigating, setNavigating] = useState(false)
  const [direction, setDirection] = useState<"forward" | "back">("forward")

  const question = QUESTIONS[step]

  // Each step renders only its own typed options, so the string arg is safe.
  function handleSelect(opt: string) {
    if (step === 0) {
      setLength(opt as TripLength)
      setDirection("forward")
      setStep(1)
    } else if (step === 1) {
      setBudget(opt as Budget)
      setDirection("forward")
      setStep(2)
    } else {
      setGroup(opt as Group)
      setNavigating(true)

      const resolvedBudget = budget ?? "mid"
      const params = new URLSearchParams()
      params.set("price", BUDGET_TO_PRICE[resolvedBudget])
      params.set("bestFor", GROUP_TO_BEST_FOR[opt as Group])

      const destination = length === "short" ? "/cruises" : "/tours"
      // Tours support duration filter with "medium"/"long"; cruises don't have a
      // matching bucket for the "short" entry point so we skip it.
      if (destination === "/tours" && length) params.set("duration", length)

      setTimeout(() => {
        router.push(`${destination}?${params.toString()}`)
      }, 600)
    }
  }

  function handleBack() {
    setDirection("back")
    if (step === 1) {
      setLength(null)
      setStep(0)
    } else if (step === 2) {
      setGroup(null)
      setStep(1)
    }
  }

  const slideVariants = {
    initial: (dir: "forward" | "back") => ({
      opacity: 0,
      x: dir === "forward" ? 24 : -24,
    }),
    animate: { opacity: 1, x: 0 },
    exit: (dir: "forward" | "back") => ({
      opacity: 0,
      x: dir === "forward" ? -24 : 24,
    }),
  }

  return (
    <div className={cn("rounded-2xl bg-white/90 p-5 shadow-lg backdrop-blur-sm", className)}>
      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
        {t("step", { current: step + 1, total: 3 })}
      </p>

      {step > 0 && !navigating && (
        <button
          type="button"
          onClick={handleBack}
          className="mt-2 mb-1 flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          {t("back")}
        </button>
      )}

      <AnimatePresence mode="wait" custom={direction}>
        {navigating ? (
          <motion.div
            key="navigating"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-3 py-6"
          >
            <div className="size-6 animate-spin rounded-full border-2 border-emerald-bay border-t-transparent" />
            <p className="text-sm text-muted-foreground">{t("findingTrips")}</p>
          </motion.div>
        ) : (
          <motion.div
            key={`step-${step}`}
            custom={direction}
            variants={slideVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="mt-3 flex flex-col gap-2"
          >
            <p className="mb-1 text-sm font-semibold text-foreground">
              {t(`${question.key}.question`)}
            </p>
            {question.options.map((opt) => (
              <button
                key={opt}
                type="button"
                className="w-full min-h-11 rounded-xl border border-border bg-white/80 px-5 py-3.5 text-left text-sm font-medium text-foreground transition-colors hover:border-emerald-bay hover:bg-emerald-bay/5"
                onClick={() => handleSelect(opt)}
              >
                {t(`${question.key}.${opt}`)}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
