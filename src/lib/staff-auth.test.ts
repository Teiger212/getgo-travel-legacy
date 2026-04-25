import { describe, expect, it } from "vitest"
import { isAllowedWorkspaceEmail, STAFF_ALLOWED_DOMAIN } from "@/lib/staff-auth"

// This is the security gate for /staff/*. A regression here means anyone
// with any Google account could sign in. Treat these tests as load-bearing.

describe("isAllowedWorkspaceEmail", () => {
  describe("allows", () => {
    it("a plain Workspace email", () => {
      expect(isAllowedWorkspaceEmail("eyal@getgotravel.com.vn")).toBe(true)
    })

    it("an uppercase Workspace email (case-insensitive)", () => {
      expect(isAllowedWorkspaceEmail("EYAL@GETGOTRAVEL.COM.VN")).toBe(true)
    })

    it("a mixed-case Workspace email", () => {
      expect(isAllowedWorkspaceEmail("Eyal.Teiger@GetGoTravel.Com.Vn")).toBe(true)
    })

    it("a Workspace email with a plus-tag local part", () => {
      expect(isAllowedWorkspaceEmail("eyal+walkin@getgotravel.com.vn")).toBe(true)
    })

    it("a Workspace email with dots in the local part", () => {
      expect(isAllowedWorkspaceEmail("eyal.teiger@getgotravel.com.vn")).toBe(true)
    })
  })

  describe("rejects", () => {
    it("undefined", () => {
      expect(isAllowedWorkspaceEmail(undefined)).toBe(false)
    })

    it("null", () => {
      expect(isAllowedWorkspaceEmail(null)).toBe(false)
    })

    it("an empty string", () => {
      expect(isAllowedWorkspaceEmail("")).toBe(false)
    })

    it("a personal Gmail address", () => {
      expect(isAllowedWorkspaceEmail("eyal@gmail.com")).toBe(false)
    })

    it("a foreign-domain email", () => {
      expect(isAllowedWorkspaceEmail("attacker@evil.com")).toBe(false)
    })

    it("a subdomain spoof (attacker@evil.getgotravel.com.vn)", () => {
      // The endsWith check requires `@getgotravel.com.vn` literally — a
      // subdomain pushes the `@` further left, so the suffix becomes
      // `.getgotravel.com.vn` (dot, not at-sign). Must reject.
      expect(isAllowedWorkspaceEmail("attacker@evil.getgotravel.com.vn")).toBe(false)
    })

    it("a suffix-spoof (eyal@getgotravel.com.vn.attacker.com)", () => {
      expect(isAllowedWorkspaceEmail("eyal@getgotravel.com.vn.attacker.com")).toBe(false)
    })

    it("a near-miss domain (notgetgotravel.com.vn)", () => {
      expect(isAllowedWorkspaceEmail("eyal@notgetgotravel.com.vn")).toBe(false)
    })

    it("a string with no @ at all", () => {
      expect(isAllowedWorkspaceEmail("getgotravel.com.vn")).toBe(false)
    })

    it("a Workspace-suffix string with leading whitespace", () => {
      // Defensive: a stray leading space means the email won't match
      // `endsWith("@getgotravel.com.vn")` if there's trailing junk, but
      // a leading-whitespace email is always malformed anyway. Reject.
      expect(isAllowedWorkspaceEmail("  eyal@getgotravel.com.vn ")).toBe(false)
    })
  })

  it("exposes the allowed domain as a constant for the OAuth `hd` param", () => {
    expect(STAFF_ALLOWED_DOMAIN).toBe("getgotravel.com.vn")
  })
})
