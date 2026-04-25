"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { createWalkInLead } from "@/app/actions/walk-in"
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

const STAFF_PASSWORD_KEY = "staff.walkin.password"

const PHONE_FAMILY: ContactChannel[] = ["phone", "whatsapp", "zalo"]

const CHANNEL_LABELS: Record<ContactChannel, string> = {
  phone: "Phone",
  whatsapp: "WhatsApp",
  zalo: "Zalo",
  email: "Email",
  messenger: "Messenger",
}

function savePasswordToSession(password: string) {
  try {
    sessionStorage.setItem(STAFF_PASSWORD_KEY, password)
  } catch {
    // sessionStorage may be unavailable in some contexts
  }
}

function loadPasswordFromSession(): string {
  try {
    return sessionStorage.getItem(STAFF_PASSWORD_KEY) ?? ""
  } catch {
    return ""
  }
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
    setValue,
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

  useEffect(() => {
    const saved = loadPasswordFromSession()
    if (saved) {
      setValue("staffPassword", saved)
    }
  }, [setValue])

  async function onSubmit(data: WalkInFormData) {
    setStatus(null)
    savePasswordToSession(data.staffPassword)

    const result = await createWalkInLead(data)

    if (!result.success) {
      if (result.error === "unauthorized") {
        setStatus({ type: "error", text: "Incorrect staff password." })
      } else if (result.error === "crm_not_configured") {
        setStatus({ type: "error", text: "CRM is not configured. Contact your administrator." })
      } else {
        setStatus({ type: "error", text: `Failed to save: ${result.error}` })
      }
      return
    }

    setStatus({ type: "success", text: "Walk-in saved to CRM." })

    const savedPassword = data.staffPassword
    reset(DEFAULT_VALUES)
    setValue("staffPassword", savedPassword)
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
        <div className="space-y-1.5">
          <Label htmlFor="staffPassword">Staff password</Label>
          <Input
            id="staffPassword"
            type="password"
            autoComplete="current-password"
            {...register("staffPassword")}
          />
          {errors.staffPassword && (
            <p className="text-sm text-red-600">{errors.staffPassword.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="name">Name (optional)</Label>
          <Input
            id="name"
            type="text"
            placeholder="Name (if offered)"
            autoComplete="off"
            {...register("name")}
          />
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
            <Input
              id="phone"
              type="tel"
              placeholder="+84 9xx xxx xxx"
              autoComplete="off"
              {...register("phone")}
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

        <div className="space-y-1.5">
          <Label htmlFor="travelDates">Travel dates (optional)</Label>
          <Input
            id="travelDates"
            type="text"
            placeholder="e.g. mid-June, around 15 July, next month"
            autoComplete="off"
            {...register("travelDates")}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pax">Number of guests</Label>
          <Input
            id="pax"
            type="number"
            min={1}
            max={50}
            {...register("pax", { valueAsNumber: true })}
          />
          {errors.pax && <p className="text-sm text-red-600">{errors.pax.message}</p>}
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
