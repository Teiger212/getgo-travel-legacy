"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { createWalkInLead } from "@/app/actions/walk-in"
import { DatePickerField } from "@/components/forms/date-picker-field"
import { GuestCounterField } from "@/components/forms/guest-counter-field"
import { PhoneField } from "@/components/forms/phone-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  CONTACT_CHANNELS,
  type ContactChannel,
  type WalkInFormData,
  walkInSchema,
} from "@/lib/schemas/walk-in"

const PHONE_FAMILY: ContactChannel[] = ["phone", "whatsapp", "zalo"]

const CHANNEL_LABELS: Record<ContactChannel, string> = {
  phone: "Phone",
  whatsapp: "WhatsApp",
  zalo: "Zalo",
  email: "Email",
  messenger: "Messenger",
}

type StatusMessage = { type: "success" | "error"; text: string } | null

const DEFAULT_VALUES: Partial<WalkInFormData> = {
  contactChannels: ["phone"],
  interest: "both",
  pax: 2,
  email: "",
  messengerHandle: "",
}

export function WalkInForm() {
  const [status, setStatus] = useState<StatusMessage>(null)

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<WalkInFormData>({
    resolver: zodResolver(walkInSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const channels = useWatch({ control, name: "contactChannels" }) ?? []
  const showPhone = channels.some((c) => PHONE_FAMILY.includes(c))
  const showEmail = channels.includes("email")
  const showMessenger = channels.includes("messenger")

  async function onSubmit(data: WalkInFormData) {
    setStatus(null)

    const result = await createWalkInLead(data)

    if (!result.success) {
      if (result.error === "unauthorized") {
        setStatus({ type: "error", text: "You're signed out. Refresh and sign in again." })
      } else if (result.error === "crm_not_configured") {
        setStatus({ type: "error", text: "CRM is not configured. Contact your administrator." })
      } else if (result.error === "INVALID_PHONE_NUMBER") {
        setStatus({
          type: "error",
          text: "CRM rejected the phone number. Double-check the country and digits, then try again.",
        })
      } else if (result.error === "invalid_email") {
        setStatus({
          type: "error",
          text: "That email looks invalid (no MX record or disposable). Double-check and try again.",
        })
      } else if (result.error === "no_person_created") {
        setStatus({
          type: "error",
          text: "CRM accepted the request but didn't return a record. Check Twenty before re-submitting.",
        })
      } else if (result.error === "internal_payload_error") {
        setStatus({
          type: "error",
          text: "Internal error preparing the submission. Refresh and try again — if it persists, contact your administrator.",
        })
      } else {
        const httpMatch = result.error.match(/^http_(\d+)$/)
        const text = httpMatch
          ? `Something went wrong. HTTP code: ${httpMatch[1]}.`
          : `Failed to save: ${result.error}`
        setStatus({ type: "error", text })
      }
      return
    }

    setStatus({ type: "success", text: "Walk-in saved to CRM." })
    reset(DEFAULT_VALUES)
  }

  return (
    <div>
      {status && (
        <div
          className={`mb-6 rounded-md px-4 py-3 text-sm ${
            status.type === "success" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"
          }`}
        >
          {status.text}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="firstName">First name</Label>
            <Input
              id="firstName"
              type="text"
              placeholder="As on passport"
              autoComplete="given-name"
              minLength={2}
              maxLength={30}
              {...register("firstName")}
            />
            {errors.firstName && <p className="text-sm text-red-600">{errors.firstName.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastName">
              Last name <span className="text-neutral-500">(optional)</span>
            </Label>
            <Input
              id="lastName"
              type="text"
              placeholder="As on passport"
              autoComplete="family-name"
              maxLength={30}
              {...register("lastName")}
            />
            {errors.lastName && <p className="text-sm text-red-600">{errors.lastName.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Contact channels</Label>
          <Controller
            name="contactChannels"
            control={control}
            render={({ field }) => (
              <div className="flex flex-wrap gap-3 pt-1">
                {CONTACT_CHANNELS.map((ch) => {
                  const value = field.value ?? []
                  const checked = value.includes(ch)
                  const id = `channel-${ch}`
                  return (
                    <label
                      key={ch}
                      htmlFor={id}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <Checkbox
                        id={id}
                        checked={checked}
                        onCheckedChange={(next) => {
                          field.onChange(
                            next === true ? [...value, ch] : value.filter((c) => c !== ch),
                          )
                        }}
                      />
                      <span>{CHANNEL_LABELS[ch]}</span>
                    </label>
                  )
                })}
              </div>
            )}
          />
          {errors.contactChannels && (
            <p className="text-sm text-red-600">{errors.contactChannels.message}</p>
          )}
        </div>

        {showPhone && (
          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone / contact</Label>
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
            {errors.phone && <p className="text-sm text-red-600">{errors.phone.message}</p>}
          </div>
        )}

        {showEmail && (
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email && <p className="text-sm text-red-600">{errors.email.message}</p>}
          </div>
        )}

        {showMessenger && (
          <div className="space-y-1.5">
            <Label htmlFor="messengerHandle">Messenger handle</Label>
            <Input
              id="messengerHandle"
              type="text"
              placeholder="facebook.com/username or m.me/username"
              autoComplete="off"
              {...register("messengerHandle")}
            />
            {errors.messengerHandle && (
              <p className="text-sm text-red-600">{errors.messengerHandle.message}</p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="interest">Interest</Label>
          <select
            id="interest"
            className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-bay"
            {...register("interest")}
          >
            <option value="cruise">Cruise</option>
            <option value="tour">Tour</option>
            <option value="both">Both</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="travelDates">
              Travel date <span className="text-neutral-500">(optional)</span>
            </Label>
            <Controller
              name="travelDates"
              control={control}
              render={({ field }) => (
                <DatePickerField
                  id="travelDates"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  hasError={Boolean(errors.travelDates)}
                />
              )}
            />
            {errors.travelDates && (
              <p className="text-sm text-red-600">{errors.travelDates.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pax">Number of guests</Label>
            <Controller
              name="pax"
              control={control}
              render={({ field }) => (
                <GuestCounterField
                  id="pax"
                  value={field.value}
                  onChange={field.onChange}
                  min={1}
                  max={50}
                  hasError={Boolean(errors.pax)}
                  decreaseAriaLabel="Fewer guests"
                  increaseAriaLabel="More guests"
                />
              )}
            />
            {errors.pax && <p className="text-sm text-red-600">{errors.pax.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note">Note (optional)</Label>
          <Textarea
            id="note"
            rows={3}
            placeholder="Anything else worth noting..."
            {...register("note")}
          />
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? "Saving..." : "Save to CRM"}
        </Button>
      </form>
    </div>
  )
}
