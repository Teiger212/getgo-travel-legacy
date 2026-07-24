"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, Check, CheckCircle2, Loader2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState, useTransition } from "react"
import { Controller, useForm } from "react-hook-form"
import { sendContactEmail } from "@/app/actions/contact"
import { PhoneField } from "@/components/forms/phone-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Link, usePathname } from "@/i18n/navigation"
import {
  captureAttributionState,
  readAttributionState,
  serializeAttributionSnapshot,
} from "@/lib/analytics/attribution"
import {
  trackContactFormStart,
  trackContactFormSubmit,
  trackContactFormSuccess,
  trackContactFormView,
  trackQualifiedLead,
} from "@/lib/analytics/events"
import { type ContactFormData, contactSchema } from "@/lib/schemas/contact"
import { useClientSearchParams } from "@/lib/use-client-search-params"
import { cn } from "@/lib/utils"

export function ContactForm() {
  const t = useTranslations("contact")
  const locale = useLocale()
  const pathname = usePathname()
  const searchParams = useClientSearchParams()
  const search = searchParams.toString()

  const product = searchParams.get("product")
  const type = searchParams.get("type")
  const cabin = searchParams.get("cabin")
  const guests = searchParams.get("guests")
  const checkin = searchParams.get("checkin")
  const travelDatesParam = checkin ?? null
  const groupSizeParam = guests ?? null

  const [isPending, startTransition] = useTransition()
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const [submittedAt] = useState(() => Date.now())
  const hasTrackedView = useRef(false)
  const hasTrackedStart = useRef(false)
  // Scroll to form card when arriving from a product CTA — skip the hero/channels block.
  useEffect(() => {
    if (!product) return
    const card = document.getElementById("contact-form-card")
    if (!card) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
  }, [product])

  const bookingDetails = [
    cabin && `Cabin: ${cabin}`,
    guests && `Guests: ${guests}`,
    checkin && `Check-in: ${checkin}`,
  ]
    .filter(Boolean)
    .join("\n")
  const defaultMessage = bookingDetails
    ? `I'd like to book the following:\n${bookingDetails}\n\n`
    : ""

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    control,
    formState: { errors, touchedFields },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      attributionFirstTouch: "",
      attributionLastTouch: "",
      product: product ?? undefined,
      submittedAt,
      type: type ?? undefined,
      website: "",
      message: defaultMessage,
      travelDates: travelDatesParam ?? "",
      groupSize: groupSizeParam ?? "",
    },
  })

  useEffect(() => {
    const attribution = captureAttributionState({
      locale,
      pathname,
      referrer: document.referrer,
      search,
    })

    setValue("attributionFirstTouch", serializeAttributionSnapshot(attribution.firstTouch))
    setValue("attributionLastTouch", serializeAttributionSnapshot(attribution.lastTouch))

    if (hasTrackedView.current) {
      return
    }

    hasTrackedView.current = true
    trackContactFormView({
      attribution,
      cabin: cabin ?? undefined,
      checkin: checkin ?? undefined,
      guests: guests ?? undefined,
      inquiryType: type ?? undefined,
      locale,
      pagePath: pathname,
      product: product ?? undefined,
    })
  }, [cabin, checkin, guests, locale, pathname, product, search, setValue, type])

  function trackFormStartIfNeeded() {
    if (hasTrackedStart.current) {
      return
    }

    hasTrackedStart.current = true
    trackContactFormStart({
      attribution: readAttributionState(),
      cabin: cabin ?? undefined,
      checkin: checkin ?? undefined,
      guests: guests ?? undefined,
      inquiryType: type ?? undefined,
      locale,
      pagePath: pathname,
      product: product ?? undefined,
    })
  }

  function onSubmit(data: ContactFormData) {
    setSubmitError(false)
    const attribution = readAttributionState()
    trackContactFormSubmit({
      attribution,
      cabin: cabin ?? undefined,
      checkin: checkin ?? undefined,
      guests: guests ?? undefined,
      inquiryType: type ?? undefined,
      locale,
      pagePath: pathname,
      product: product ?? undefined,
    })
    startTransition(async () => {
      const result = await sendContactEmail(data)
      if (result.success) {
        setIsSubmitted(true)
        reset({
          attributionFirstTouch: data.attributionFirstTouch,
          attributionLastTouch: data.attributionLastTouch,
          message: defaultMessage,
          product: product ?? undefined,
          submittedAt,
          type: type ?? undefined,
          website: "",
          travelDates: "",
          groupSize: "",
        })
        if (result.delivered) {
          trackContactFormSuccess({
            attribution,
            cabin: cabin ?? undefined,
            checkin: checkin ?? undefined,
            guests: guests ?? undefined,
            inquiryType: type ?? undefined,
            locale,
            pagePath: pathname,
            product: product ?? undefined,
          })
        }
        if (result.qualifiedLead) {
          // Read the shortlist cookie client-side — its presence means the
          // user captured a shortlist earlier in the same session/device,
          // which is the signal we want `lead_source: "shortlist"` to carry.
          const hasShortlistCookie =
            typeof document !== "undefined" && document.cookie.includes("getgo_shortlist_v1=")
          trackQualifiedLead({
            attribution,
            cabin: cabin ?? undefined,
            checkin: checkin ?? undefined,
            guests: guests ?? undefined,
            inquiryType: type ?? undefined,
            leadSource: hasShortlistCookie ? "shortlist" : undefined,
            locale,
            pagePath: pathname,
            product: product ?? undefined,
          })
        }
      } else if (result.error === "invalid_email") {
        setError("email", { message: t("invalidEmailDomain") })
      } else if (result.error === "rate_limited") {
        setSubmitError(true)
      } else {
        setSubmitError(true)
      }
    })
  }

  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="size-8 text-primary" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-foreground">{t("messageSentSuccess")}</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{t("messageSentFollowUp")}</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <Link href="/cruises" className="text-sm font-medium text-primary hover:underline">
            {t("successBrowseCruises")} &rarr;
          </Link>
          <Link
            href="/tours"
            className="text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            {t("successBrowseTours")}
          </Link>
        </div>
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => {
            setIsSubmitted(false)
            setSubmitError(false)
          }}
        >
          {t("sendAnother")}
        </Button>
      </div>
    )
  }

  return (
    <form
      className="space-y-6"
      noValidate
      onFocusCapture={trackFormStartIfNeeded}
      onSubmit={handleSubmit(onSubmit)}
    >
      {product && (
        <div className="bg-muted rounded-lg p-4 mb-6">
          <p className="text-sm font-medium">
            {t("inquiringAbout")} <span className="font-semibold">{product}</span>
          </p>
          {(cabin || guests || checkin) && (
            <div className="mt-2 text-sm text-muted-foreground space-y-0.5">
              {cabin && (
                <p>
                  {t("cabinLabel")} {cabin}
                </p>
              )}
              {guests && (
                <p>
                  {t("guestsLabel")} {guests}
                </p>
              )}
              {checkin && (
                <p>
                  {t("checkinLabel")} {checkin}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-4"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div className="flex-1">
            <p className="text-sm text-destructive">{t("messageSentError")}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">{t("fullName")}</Label>
          <div className="relative">
            <Input
              id="name"
              placeholder={t("namePlaceholder")}
              autoComplete="name"
              className={cn(errors.name && "border-destructive focus-visible:ring-destructive")}
              {...register("name")}
            />
            {touchedFields.name && !errors.name && (
              <Check className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
            )}
          </div>
          {errors.name && <p className="text-destructive text-sm mt-1">{errors.name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">{t("email")}</Label>
          <div className="relative">
            <Input
              id="email"
              type="email"
              placeholder={t("emailPlaceholder")}
              autoComplete="email"
              className={cn(errors.email && "border-destructive focus-visible:ring-destructive")}
              {...register("email")}
            />
            {touchedFields.email && !errors.email && (
              <Check className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-primary" />
            )}
          </div>
          {errors.email && <p className="text-destructive text-sm mt-1">{errors.email.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">
          {t("phoneWhatsApp")} <span className="text-muted-foreground">({t("optional")})</span>
        </Label>
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <PhoneField
              id="phone"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              hasError={Boolean(errors.phone)}
            />
          )}
        />
        {errors.phone && <p className="text-destructive text-sm mt-1">{errors.phone.message}</p>}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="travelDates">
            {t("travelDates")} <span className="text-muted-foreground">({t("optional")})</span>
          </Label>
          <Input
            id="travelDates"
            placeholder={t("travelDatesPlaceholder")}
            {...register("travelDates")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="groupSize">
            {t("groupSize")} <span className="text-muted-foreground">({t("optional")})</span>
          </Label>
          <Input
            id="groupSize"
            placeholder={t("groupSizePlaceholder")}
            {...register("groupSize")}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">{t("message")}</Label>
        <Textarea
          id="message"
          placeholder={t("messagePlaceholder")}
          className={cn(
            "min-h-32",
            errors.message && "border-destructive focus-visible:ring-destructive",
          )}
          {...register("message")}
        />
        {errors.message && (
          <p className="text-destructive text-sm mt-1">{errors.message.message}</p>
        )}
      </div>

      <input type="hidden" {...register("attributionFirstTouch")} />
      <input type="hidden" {...register("attributionLastTouch")} />
      <input type="hidden" {...register("product")} />
      <input
        type="hidden"
        value={submittedAt}
        {...register("submittedAt", { valueAsNumber: true })}
      />
      <input type="hidden" {...register("type")} />
      <div
        className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
        aria-hidden="true"
      >
        <Label htmlFor="website">Website</Label>
        <Input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isPending}
        className="w-full transition-transform active:translate-y-0.5 sm:w-auto"
      >
        {isPending ? (
          <>
            <Loader2 className="size-4 animate-spin mr-2" />
            {t("sending")}
          </>
        ) : (
          t("sendMessage")
        )}
      </Button>
    </form>
  )
}
