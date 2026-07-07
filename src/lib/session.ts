import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readDb } from "./store";
import type { Member } from "./types";

const COOKIE = "fv_member";

/**
 * Demo session: a cookie holding the signed-in member id.
 * Swap seam: replace with Clerk's auth() and map clerkUserId -> member.
 */
export async function getSessionMember(): Promise<Member | null> {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;
  const db = await readDb();
  const m = db.members.find((x) => x.id === id);
  return m && m.status === "active" ? m : null;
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
