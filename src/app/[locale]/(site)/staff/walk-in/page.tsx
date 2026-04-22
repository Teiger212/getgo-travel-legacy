import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { WalkInForm } from "./walk-in-form"

export async function generateMetadata(): Promise<Metadata> {
  return {
    robots: "noindex",
    title: "Walk-in Entry",
  }
}

interface WalkInPageProps {
  params: Promise<{ locale: string }>
}

export default async function WalkInPage({ params }: WalkInPageProps) {
  const { locale } = await params
  setRequestLocale(locale)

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
