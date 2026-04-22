"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { createWalkInLead } from "@/app/actions/walk-in"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import type { WalkInFormData } from "@/lib/schemas/walk-in"
import { walkInSchema } from "@/lib/schemas/walk-in"

const STAFF_PASSWORD_KEY = "staff.walkin.password"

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

export function WalkInForm() {
  const [status, setStatus] = useState<StatusMessage>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<WalkInFormData>({
    resolver: zodResolver(walkInSchema),
    defaultValues: {
      contactType: "phone",
      interest: "both",
      pax: 2,
    },
  })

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

    // Reset form but keep password (already saved to sessionStorage above)
    const savedPassword = data.staffPassword
    reset({ contactType: "phone", interest: "both", pax: 2 })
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
        {/* Staff password */}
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

        {/* Name */}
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

        {/* Phone + contact type */}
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
          <div className="flex gap-4 pt-1">
            {(["phone", "whatsapp", "zalo"] as const).map((type) => (
              <label key={type} className="flex cursor-pointer items-center gap-1.5 text-sm">
                <input type="radio" value={type} {...register("contactType")} />
                <span className="capitalize">{type}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Interest */}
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

        {/* Travel dates */}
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

        {/* Pax */}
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

        {/* Note */}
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
