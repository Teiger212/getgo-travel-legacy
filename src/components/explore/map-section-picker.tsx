"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import type { useTranslations } from "next-intl"
import { mapSegments } from "@/data/map-manifest"
import {
  type SectionId,
  sectionAriaKey,
  sectionLabelKey,
  sectionOrder,
  sectionSegmentKey,
} from "./map-data"

export function MasterView({
  t,
  onSelect,
  shouldReduceMotion = false,
}: {
  t: ReturnType<typeof useTranslations<"explore">>
  onSelect: (id: SectionId) => void
  shouldReduceMotion?: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
      className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6"
    >
      {sectionOrder.map((id) => {
        const segment = mapSegments[sectionSegmentKey[id]]
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bay"
          >
            {segment ? (
              <Image
                src={segment.src}
                alt={t(sectionAriaKey[id])}
                width={segment.width}
                height={segment.height}
                placeholder="blur"
                blurDataURL={segment.lqip}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                sizes="(min-width: 768px) 33vw, 100vw"
              />
            ) : (
              <div className="h-full w-full bg-neutral-100" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-left">
              <h3 className="text-xl font-bold text-white sm:text-2xl">{t(sectionLabelKey[id])}</h3>
              <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition-all duration-300 group-hover:gap-2.5">
                {t("mapExploreSection")}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a.75.75 0 0 1 .75-.75h10.638l-3.96-3.96a.75.75 0 1 1 1.06-1.06l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06l3.96-3.96H3.75A.75.75 0 0 1 3 10Z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </div>
          </button>
        )
      })}
    </motion.div>
  )
}
