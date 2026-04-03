"use client"

import { AnimatePresence, motion } from "framer-motion"
import Image from "next/image"
import { useState } from "react"
import { FadeIn } from "@/components/animations/fade-in"
import { SectionHeader } from "@/components/shared/section-header"
import { urlFor } from "@/sanity/lib/image"
import type { TEAM_MEMBERS_QUERY_RESULT } from "@/sanity/types.generated"

type TeamMember = Extract<TEAM_MEMBERS_QUERY_RESULT[number], { name: string }>

interface TeamSectionProps {
  team: TeamMember[]
  title: string
  subtitle: string
  photoPlaceholder: string
}

export function TeamSection({ team, title, subtitle, photoPlaceholder }: TeamSectionProps) {
  return (
    <section>
      <div className="mx-auto max-w-6xl">
        <SectionHeader title={title} subtitle={subtitle} centered />

        {/* Desktop — 2x2 editorial grid */}
        <div className="mt-14 hidden gap-x-12 gap-y-14 sm:grid sm:grid-cols-2 lg:gap-x-16 lg:gap-y-16">
          {team.map((member, index) => (
            <FadeIn key={member._id} direction="up" delay={index * 0.08}>
              <div className="flex flex-row gap-6">
                <MemberPhoto member={member} placeholder={photoPlaceholder} size="desktop" />
                <div className="flex flex-col justify-center">
                  <h3 className="text-lg font-semibold text-foreground">{member.name}</h3>
                  {member.role && (
                    <p className="mt-0.5 text-sm font-medium text-primary">{member.role}</p>
                  )}
                  {member.bio && (
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground italic">
                      &ldquo;{member.bio}&rdquo;
                    </p>
                  )}
                </div>
              </div>
            </FadeIn>
          ))}
        </div>

        {/* Mobile — interactive expandable cards */}
        <div className="mt-10 flex flex-col gap-3 sm:hidden">
          {team.map((member, index) => (
            <TeamCard
              key={member._id}
              member={member}
              placeholder={photoPlaceholder}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function TeamCard({
  member,
  placeholder,
  index,
}: {
  member: TeamMember
  placeholder: string
  index: number
}) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4, ease: "easeOut" }}
    >
      <motion.button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200/60 text-left"
        whileTap={{ scale: 0.98 }}
        layout
      >
        <motion.div className="flex items-center gap-4 p-4" layout="position">
          <MemberPhoto member={member} placeholder={placeholder} size="mobile" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-foreground">{member.name}</h3>
            {member.role && (
              <p className="mt-0.5 text-sm font-medium text-primary">{member.role}</p>
            )}
          </div>
          <motion.span
            className="shrink-0 text-neutral-400 text-xl"
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            &#x25BE;
          </motion.span>
        </motion.div>

        <AnimatePresence initial={false}>
          {isOpen && member.bio && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
              className="overflow-hidden"
            >
              <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground italic">
                &ldquo;{member.bio}&rdquo;
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </motion.div>
  )
}

function MemberPhoto({
  member,
  placeholder,
  size,
}: {
  member: TeamMember
  placeholder: string
  size: "desktop" | "mobile"
}) {
  const sizeClasses = size === "desktop" ? "size-40 rounded-xl" : "size-14 rounded-lg"

  if (!member.photo) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden bg-neutral-200 text-xs text-neutral-400 ${sizeClasses}`}
      >
        {placeholder}
      </div>
    )
  }

  const dim = size === "desktop" ? 320 : 112

  return (
    <div className={`relative shrink-0 overflow-hidden ${sizeClasses}`}>
      <Image
        src={urlFor(member.photo).width(dim).height(dim).auto("format").quality(80).url()}
        alt={member.photo?.alt || member.name}
        fill
        className="object-cover object-top"
        sizes={size === "desktop" ? "160px" : "56px"}
        {...(member.photoLqip
          ? { placeholder: "blur" as const, blurDataURL: member.photoLqip as string }
          : {})}
      />
    </div>
  )
}
