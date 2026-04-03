"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState, useTransition } from "react"
import { useForm } from "react-hook-form"
import { sendContactEmail } from "@/app/actions/contact"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { type ContactFormData, contactSchema } from "@/lib/schemas/contact"
import { cn } from "@/lib/utils"

interface ContactFormProps {
  product?: string | null
  type?: string | null
  cabin?: string | null
  guests?: string | null
  checkin?: string | null
}

export function ContactForm({ product, type, cabin, guests, checkin }: ContactFormProps) {
  const t = useTranslations("contact")

  const [isPending, startTransition] = useTransition()
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState(false)

  // Build pre-filled message from booking params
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
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      product: product ?? undefined,
      type: type ?? undefined,
      message: defaultMessage,
    },
  })

  function onSubmit(data: ContactFormData) {
    setSubmitError(false)
    startTransition(async () => {
      const result = await sendContactEmail(data)
      if (result.success) {
        setIsSubmitted(true)
        reset()
      } else if (result.error === "invalid_email") {
        setError("email", { message: t("invalidEmailDomain") })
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
    <form className="space-y-6" noValidate onSubmit={handleSubmit(onSubmit)}>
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
          <Input
            id="name"
            placeholder={t("namePlaceholder")}
            autoComplete="name"
            className={cn(errors.name && "border-destructive focus-visible:ring-destructive")}
            {...register("name")}
          />
          {errors.name && <p className="text-destructive text-sm mt-1">{errors.name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">{t("email")}</Label>
          <Input
            id="email"
            type="email"
            placeholder={t("emailPlaceholder")}
            autoComplete="email"
            className={cn(errors.email && "border-destructive focus-visible:ring-destructive")}
            {...register("email")}
          />
          {errors.email && <p className="text-destructive text-sm mt-1">{errors.email.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="phone">
          {t("phoneWhatsApp")} <span className="text-muted-foreground">({t("optional")})</span>
        </Label>
        <Input
          id="phone"
          type="tel"
          placeholder={t("phonePlaceholder")}
          autoComplete="tel"
          {...register("phone")}
        />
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

      {/* Hidden fields for product context */}
      <input type="hidden" {...register("product")} />
      <input type="hidden" {...register("type")} />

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
