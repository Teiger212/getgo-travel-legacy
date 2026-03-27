"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { sendContactEmail } from "@/app/actions/contact"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { type ContactFormData, contactSchema } from "@/lib/schemas/contact"

export function ContactForm() {
  const t = useTranslations("contact")
  const searchParams = useSearchParams()
  const product = searchParams.get("product")
  const type = searchParams.get("type")
  const cabin = searchParams.get("cabin")
  const guests = searchParams.get("guests")
  const checkin = searchParams.get("checkin")

  const [isPending, startTransition] = useTransition()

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
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      product: product ?? undefined,
      type: type ?? undefined,
      message: defaultMessage,
    },
  })

  function onSubmit(data: ContactFormData) {
    startTransition(async () => {
      const result = await sendContactEmail(data)
      if (result.success) {
        toast.success(t("messageSentSuccess"))
        reset()
      } else {
        toast.error(t("messageSentError"))
      }
    })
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

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">{t("fullName")}</Label>
          <Input
            id="name"
            placeholder={t("namePlaceholder")}
            autoComplete="name"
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
          className="min-h-32"
          {...register("message")}
        />
        {errors.message && (
          <p className="text-destructive text-sm mt-1">{errors.message.message}</p>
        )}
      </div>

      {/* Hidden fields for product context */}
      <input type="hidden" {...register("product")} />
      <input type="hidden" {...register("type")} />

      <Button type="submit" size="lg" disabled={isPending} className="w-full sm:w-auto">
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
