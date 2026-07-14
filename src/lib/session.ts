import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authMode } from "./auth-config";
import { mutateDb, newId, readDb } from "./store";
import type { Member } from "./types";

const COOKIE = "fv_member";

/**
 * Session resolution.
 *
 * Demo mode (no Clerk keys): a cookie holding the signed-in member id.
 * Clerk mode: Clerk's auth() mapped to a member — by `clerkUserId` first,
 * else by matching a verified Clerk email to the member's `email`
 * (case-insensitive), persisting `clerkUserId` on first match.
 */
export async function getSessionMember(): Promise<Member | null> {
  if (authMode() === "clerk") return getClerkSessionMember();
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;
  const db = await readDb();
  const m = db.members.find((x) => x.id === id);
  return m && m.status === "active" ? m : null;
}

async function getClerkSessionMember(): Promise<Member | null> {
  const { auth } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  if (!userId) return null;
  const db = await readDb();
  let m: Member | undefined = db.members.find((x) => x.clerkUserId === userId);
  if (!m) {
    const emails = await getVerifiedClerkEmails();
    const candidate = db.members.find(
      (x) => !x.clerkUserId && x.email && emails.includes(x.email.toLowerCase()),
    );
    if (candidate) {
      m = await mutateDb((d) => {
        const t = d.members.find((x) => x.id === candidate.id);
        if (!t || (t.clerkUserId && t.clerkUserId !== userId)) return undefined;
        if (!t.clerkUserId) {
          t.clerkUserId = userId;
          d.audit.unshift({
            id: newId("a"),
            at: new Date().toISOString(),
            actor: t.id,
            action: "auth.link",
            detail: `Linked a Clerk account to ${t.fullName} by verified email`,
          });
        }
        return t;
      });
    }
  }
  return m && m.status === "active" ? m : null;
}

/** Lower-cased verified email addresses of the signed-in Clerk user. Clerk mode only. */
export async function getVerifiedClerkEmails(): Promise<string[]> {
  const { currentUser } = await import("@clerk/nextjs/server");
  const user = await currentUser();
  return (user?.emailAddresses ?? [])
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
}

export async function requireMember(): Promise<Member> {
  const m = await getSessionMember();
  if (!m) redirect("/sign-in");
  return m;
}

export async function requireAdmin(): Promise<Member> {
  const m = await requireMember();
  if (m.role !== "admin") redirect("/");
  return m;
}

export const SESSION_COOKIE = COOKIE;
