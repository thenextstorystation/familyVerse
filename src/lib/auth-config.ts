/**
 * Which auth system is active.
 *
 * "clerk" — both Clerk env keys are configured; real authentication via Clerk.
 * "demo"  — no keys; the zero-config demo member-picker sign-in (cookie session).
 *
 * Keys are read at build/boot, so a static check is fine — the mode never
 * changes within a running process.
 */
export function authMode(): "clerk" | "demo" {
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
    ? "clerk"
    : "demo";
}
