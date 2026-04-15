"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useLocale, useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { sendShortlistEmailAction } from "@/app/actions/shortlist"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useShortlist } from "@/hooks/use-shortlist"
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
  const locale = useLocale() as ShortlistEmailInput["locale"]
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
      <p role="status" className="mt-6 rounded-lg bg-emerald-bay/10 p-4 text-sm text-emerald-bay">
        {t("success")}
      </p>
    )
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
      <h3 className="text-lg font-semibold text-foreground">{t("heading")}</h3>

      <input type="hidden" {...register("locale")} value={locale} />
      <input
        type="hidden"
        value={mountedAt.current}
        {...register("submittedAt", { valueAsNumber: true })}
      />

      {/* Honeypot — visually hidden, not a part of zod validation */}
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

      <div className="space-y-1">
        <label htmlFor="shortlist-email" className="block text-sm font-medium text-foreground">
          {t("emailLabel")}
        </label>
        <Input
          id="shortlist-email"
          type="email"
          autoComplete="email"
          placeholder={t("emailPlaceholder")}
          {...register("email")}
        />
      </div>

      <label className="flex items-start gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border border-input text-primary focus-visible:outline-2 focus-visible:outline-emerald-bay"
          {...register("consent")}
        />
        <span>
          {t("consent")}{" "}
          <Link href="/privacy" className="underline hover:text-emerald-bay">
            {t("privacyLink")}
          </Link>
        </span>
      </label>

      <Button type="submit" disabled={!isValid || !consent || submitting} className="w-full">
        {submitting ? t("sending") : t("submit")}
      </Button>

      {status === "error_email" && (
        <p role="alert" className="text-sm text-red-600">
          {t("errorInvalidEmail")}
        </p>
      )}
      {status === "error_generic" && (
        <p role="alert" className="text-sm text-red-600">
          {t("errorGeneric", { email: replyToEmail })}
        </p>
      )}
    </form>
  )
}
