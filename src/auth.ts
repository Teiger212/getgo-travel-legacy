import NextAuth from "next-auth"
import Google from "next-auth/providers/google"

const ALLOWED_DOMAIN = "getgotravel.com.vn"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      authorization: { params: { hd: ALLOWED_DOMAIN, prompt: "select_account" } },
    }),
  ],
  callbacks: {
    async signIn({ profile }) {
      // Server-side defense in depth: the `hd` param above filters at the Google
      // login screen, but it's a hint, not a guarantee. Reject any session whose
      // verified email isn't on the Workspace domain.
      const email = profile?.email?.toLowerCase()
      return Boolean(email && email.endsWith(`@${ALLOWED_DOMAIN}`))
    },
  },
  pages: { signIn: "/staff/signin" },
})
