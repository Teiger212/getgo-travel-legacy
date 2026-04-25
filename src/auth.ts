import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import { isAllowedWorkspaceEmail, STAFF_ALLOWED_DOMAIN } from "@/lib/staff-auth"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      authorization: { params: { hd: STAFF_ALLOWED_DOMAIN, prompt: "select_account" } },
    }),
  ],
  callbacks: {
    // Server-side defense in depth: the `hd` param filters at the Google
    // login screen but it's a hint, not a guarantee. The signIn callback
    // is the actual security gate.
    async signIn({ profile }) {
      return isAllowedWorkspaceEmail(profile?.email)
    },
  },
  pages: { signIn: "/staff/signin" },
})
