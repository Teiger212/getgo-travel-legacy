// Domain-restriction primitives for the staff portal's auth gate.
// Kept in its own module so the security check can be unit-tested without
// importing next-auth (which is heavy and side-effect-laden).

export const STAFF_ALLOWED_DOMAIN = "getgotravel.com.vn"

/**
 * Returns true only when the email's @-suffix is exactly the allowed
 * Workspace domain. Case-insensitive. Rejects:
 *   - null / undefined / empty strings
 *   - foreign domains
 *   - subdomain spoofs ("attacker@evil.getgotravel.com.vn")
 *   - suffix spoofs   ("eyal@getgotravel.com.vn.attacker.com")
 *   - malformed strings without "@"
 */
export function isAllowedWorkspaceEmail(email: string | undefined | null): boolean {
  if (!email) return false
  return email.toLowerCase().endsWith(`@${STAFF_ALLOWED_DOMAIN}`)
}
