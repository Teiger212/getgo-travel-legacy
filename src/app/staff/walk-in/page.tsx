import type { Metadata } from "next"
import { WalkInForm } from "./walk-in-form"

export const metadata: Metadata = {
  robots: "noindex",
  title: "Walk-in Entry",
}

export default function WalkInPage() {
  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-10">
      <div className="mx-auto max-w-lg">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-900">Walk-in Entry</h1>
          <p className="mt-1 text-sm text-neutral-500">Record a walk-in visitor to CRM.</p>
        </div>
        <WalkInForm />
      </div>
    </main>
  )
}
