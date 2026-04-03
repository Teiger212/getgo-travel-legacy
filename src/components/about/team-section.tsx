import Image from "next/image"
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

        <div className="mt-14 grid gap-x-12 gap-y-14 sm:grid-cols-2 lg:gap-x-16 lg:gap-y-16">
          {team.map((member, index) => (
            <FadeIn key={member._id} direction="up" delay={index * 0.08}>
              <div className="flex flex-col gap-5 sm:flex-row sm:gap-6">
                {/* Photo — consistent square, soft corners */}
                {member.photo ? (
                  <div className="relative size-32 shrink-0 overflow-hidden rounded-xl sm:size-40">
                    <Image
                      src={urlFor(member.photo)
                        .width(320)
                        .height(320)
                        .auto("format")
                        .quality(80)
                        .url()}
                      alt={member.photo?.alt || member.name}
                      fill
                      className="object-cover object-top"
                      sizes="(max-width: 640px) 128px, 160px"
                      {...(member.photoLqip
                        ? { placeholder: "blur" as const, blurDataURL: member.photoLqip as string }
                        : {})}
                    />
                  </div>
                ) : (
                  <div className="flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-200 text-neutral-400 sm:size-40">
                    {photoPlaceholder}
                  </div>
                )}

                {/* Text — name, role, personal note */}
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
      </div>
    </section>
  )
}
