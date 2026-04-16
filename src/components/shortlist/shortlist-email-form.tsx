"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { CheckCircle2, Loader2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { sendShortlistEmailAction } from "@/app/actions/shortlist"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useShortlist } from "@/hooks/use-shortlist"
import { useTypedLocale } from "@/hooks/use-typed-locale"
import { Link, usePathname } from "@/i18n/navigation"
import { trackShortlistCapture } from "@/lib/analytics/events"
import { type ShortlistEmailInput, shortlistEmailSchema } from "@/lib/schemas/shortlist"

type FormStatus = "idle" | "submitting" | "success" | "error_email" | "error_generic"

interface ShortlistEmailFormProps {
  onSuccess?: () => void
  /** Optional override for the reply-to email shown in error copy. */
  replyToEmail?: string
}

export function ShortlistEmailForm({
  onSuccess,
  replyToEmail = "hello@lanternroute.com",
}: ShortlistEmailFormProps) {
  const t = useTranslations("shortlist.emailForm")
  const locale = useTypedLocale()
  const pagePath = usePathname()
  const { items } = useShortlist()
  const mountedAt = useRef<number>(Date.now())
  const [status, setStatus] = useState<FormStatus>("idle")

  const {
    register,
    handleSubmit,
    watch,
    formState: { isValid },
  } = useForm<ShortlistEmailInput>({
    resolver: zodResolver(shortlistEmailSchema),
    mode: "onChange",
    defaultValues: {
      email: "",
      // zod expects literal(true); RHF starts unchecked. Cast keeps typings happy —
      // the schema blocks submission until consent is actually true.
      consent: false as unknown as true,
      locale,
      state: { items, locale, version: 1 },
    },
  })

  const consent = watch("consent")
  const submitting = status === "submitting"

  const onSubmit = handleSubmit(async (data) => {
    setStatus("submitting")
    try {
      const result = await sendShortlistEmailAction({
        ...data,
        submittedAt: mountedAt.current,
        state: { items, locale, version: 1 },
      })
      if (result.success) {
        // Infer product mix for analytics (mirrors determineProductType on
        // the server but cheap enough to compute inline).
        const types = new Set(items.map((i) => i.productType))
        const productTypes =
          types.size === 1 ? ((items[0]?.productType ?? "cruise") as "cruise" | "tour") : "mixed"
        trackShortlistCapture({
          locale,
          pagePath,
          productCount: items.length,
          productTypes,
        })
        setStatus("success")
        onSuccess?.()
        return
      }
      if (result.code === "invalid_email") {
        setStatus("error_email")
        return
      }
      setStatus("error_generic")
    } catch {
      setStatus("error_generic")
    }
  })

  if (status === "success") {
    return (
      <div
        role="status"
        className="mt-6 flex items-start gap-3 rounded-lg border border-emerald-bay/20 bg-emerald-bay/5 p-4 text-sm text-emerald-bay motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
      >
        <CheckCircle2
          className="mt-0.5 h-5 w-5 flex-none motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500"
          strokeWidth={2}
          aria-hidden="true"
        />
        <div className="space-y-1.5">
          <p className="leading-relaxed">{t("success")}</p>
          <p className="text-xs text-emerald-bay/75">{t("successHint")}</p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
      <h3 className="text-lg font-semibold tracking-tight text-foreground">{t("heading")}</h3>

      <input type="hidden" {...register("locale")} value={locale} />
      <input
        type="hidden"
        value={mountedAt.current}
        {...register("submittedAt", { valueAsNumber: true })}
      />

      {/* Honeypot — visually hidden, not part of zod validation */}
      <div
        className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
        aria-hidden="true"
      >
        <label htmlFor="shortlist-website">Website</label>
        <input
          id="shortlist-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="shortlist-email" className="block text-sm font-medium text-foreground">
          {t("emailLabel")}
        </label>
        <Input
          id="shortlist-email"
          type="email"
          autoComplete="email"
          placeholder={t("emailPlaceholder")}
          aria-invalid={status === "error_email" || undefined}
          {...register("email")}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed text-foreground">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 flex-none cursor-pointer rounded border border-input text-emerald-bay accent-emerald-bay focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-bay"
          {...register("consent")}
        />
        <span>
          {t("consent")}{" "}
          <Link
            href="/privacy"
            className="underline underline-offset-2 transition-colors hover:text-emerald-bay"
          >
            {t("privacyLink")}
          </Link>
        </span>
      </label>

      <Button type="submit" disabled={!isValid || !consent || submitting} className="w-full">
        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {submitting ? t("sending") : t("submit")}
      </Button>

      {status === "error_email" && (
        <p role="alert" className="text-sm text-destructive">
          {t("errorInvalidEmail")}
        </p>
      )}
      {status === "error_generic" && (
        <p role="alert" className="text-sm text-destructive">
          {t("errorGeneric", { email: replyToEmail })}
        </p>
      )}
    </form>
  )
}
