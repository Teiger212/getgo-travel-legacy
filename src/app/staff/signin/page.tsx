import type { Metadata } from "next"
import { signIn } from "@/auth"

export const metadata: Metadata = {
  robots: "noindex",
  title: "Staff sign-in",
}

interface SignInPageProps {
  searchParams: Promise<{ callbackUrl?: string }>
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { callbackUrl } = await searchParams
  const redirectTo = callbackUrl ?? "/staff/walk-in"

  return (
    <main className="min-h-[calc(100vh-49px)] bg-neutral-50 px-4 py-16">
      <div className="mx-auto max-w-sm rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-neutral-900">Staff sign-in</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Use your @getgotravel.com.vn Google account.
        </p>
        <form
          action={async () => {
            "use server"
            await signIn("google", { redirectTo })
          }}
        >
          <button
            type="submit"
            className="mt-6 w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Sign in with Google
          </button>
        </form>
      </div>
    </main>
  )
}
