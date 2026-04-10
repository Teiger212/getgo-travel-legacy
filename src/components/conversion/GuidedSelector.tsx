"use client"

import { motion } from "framer-motion"
import { useTranslations } from "next-intl"
import { useState } from "react"

const TRIP_LENGTHS = [
  { id: "short", label: "2–3 days", value: "short" },
  { id: "medium", label: "4–7 days", value: "medium" },
  { id: "long", label: "8+ days", value: "long" },
]

const BUDGETS = [
  { id: "budget", label: "Value", value: "budget" },
  { id: "mid", label: "Mid-range", value: "mid" },
  { id: "luxury", label: "Luxury", value: "luxury" },
]

const STYLES = [
  { id: "relaxed", label: "Relaxed", value: "relaxed" },
  { id: "adventure", label: "Adventure", value: "adventure" },
  { id: "culture", label: "Culture", value: "culture" },
]

export const GuidedSelector = () => {
  const t = useTranslations("explore.selector")
  const [selections, setSelections] = useState({
    length: "",
    budget: "",
    style: "",
  })

  const handleSelect = (category: string, value: string) => {
    setSelections((prev) => ({ ...prev, [category]: value }))
  }

  const isComplete = selections.length && selections.budget && selections.style

  return (
    <section className="bg-white py-12 px-4 shadow-sm border-y border-gray-100">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold text-[#012169] mb-3">{t("title")}</h2>
          <p className="text-gray-600">{t("description")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Trip Length */}
          <div>
            <p className="block text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              {t("tripLength")}
            </p>
            <div className="flex flex-wrap gap-2">
              {TRIP_LENGTHS.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => handleSelect("length", opt.value)}
                  className={`px-4 py-2 rounded-full border transition-all duration-200 ${
                    selections.length === opt.value
                      ? "bg-[#00AF87] border-[#00AF87] text-white"
                      : "border-gray-200 text-gray-700 hover:border-[#00AF87]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Budget */}
          <div>
            <p className="block text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              {t("budget")}
            </p>
            <div className="flex flex-wrap gap-2">
              {BUDGETS.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => handleSelect("budget", opt.value)}
                  className={`px-4 py-2 rounded-full border transition-all duration-200 ${
                    selections.budget === opt.value
                      ? "bg-[#00AF87] border-[#00AF87] text-white"
                      : "border-gray-200 text-gray-700 hover:border-[#00AF87]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Travel Style */}
          <div>
            <p className="block text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
              {t("travelStyle")}
            </p>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => handleSelect("style", opt.value)}
                  className={`px-4 py-2 rounded-full border transition-all duration-200 ${
                    selections.style === opt.value
                      ? "bg-[#00AF87] border-[#00AF87] text-white"
                      : "border-gray-200 text-gray-700 hover:border-[#00AF87]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className={`px-10 py-4 rounded-xl font-bold text-lg shadow-lg transition-all ${
              isComplete
                ? "bg-[#FBBC05] text-[#012169] opacity-100"
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
            disabled={!isComplete}
            onClick={() => {
              // Here we would typically navigate or filter
              // For now, smooth scroll to results or trigger search
              window.dispatchEvent(new CustomEvent("guided-filter", { detail: selections }))
            }}
          >
            {t("showMatches")}
          </motion.button>
        </div>
      </div>
    </section>
  )
}
