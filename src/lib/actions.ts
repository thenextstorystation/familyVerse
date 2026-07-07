"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { mutateDb, newId, readDb } from "./store";
import { requireAdmin, requireMember, SESSION_COOKIE } from "./session";
import type { ReactionKind, RsvpAnswer } from "./types";

const now = () => new Date().toISOString();

function audit(db: { audit: { id: string; at: string; actor: string; action: string; detail: string }[] }, actor: string, action: string, detail: string) {
  db.audit.unshift({ id: newId("a"), at: now(), actor, action, detail });
}

// ── Auth (demo) ───────────────────────────────────────────────────
export async function signIn(formData: FormData) {
  const id = String(formData.get("memberId") ?? "");
  const db = await readDb();
  const m = db.members.find((x) => x.id === id && x.status === "active");
  if (!m) return;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect("/");
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/sign-in");
}

// ── Feed ──────────────────────────────────────────────────────────
export async function createPost(formData: FormData) {
  const me = await requireMember();
  if (me.role === "viewer") return;
  const text = String(formData.get("text") ?? "").trim();
  const pageId = String(formData.get("pageId") ?? "") || undefined;
  if (!text) return;
  await mutateDb((db) => {
    db.posts.unshift({
      id: newId("post"), author: me.id, pageId, text, createdAt: now(),
      reactions: { like: [], love: [], laugh: [] }, comments: [],
    });
  });
  revalidatePath("/");
}

export async function toggleReaction(postId: string, kind: ReactionKind) {
  const me = await requireMember();
  await mutateDb((db) => {
    const p = db.posts.find((x) => x.id === postId);
    if (!p) return;
    for (const k of Object.keys(p.reactions) as ReactionKind[]) {
      if (k === kind) continue;
      p.reactions[k] = p.reactions[k].filter((id) => id !== me.id);
    }
    const list = p.reactions[kind];
    p.reactions[kind] = list.includes(me.id) ? list.filter((id) => id !== me.id) : [...list, me.id];
  });
  revalidatePath("/");
}

export async function addComment(postId: string, formData: FormData) {
  const me = await requireMember();
  const text = String(formData.get("text") ?? "").trim();
  if (!text) return;
  await mutateDb((db) => {
    const p = db.posts.find((x) => x.id === postId);
    if (!p) return;
    p.comments.push({ id: newId("c"), author: me.id, text, createdAt: now() });
  });
  revalidatePath("/");
}

// ── Events ────────────────────────────────────────────────────────
export async function rsvp(eventId: string, answer: RsvpAnswer, headcount: number) {
  const me = await requireMember();
  await mutateDb((db) => {
    const e = db.events.find((x) => x.id === eventId);
    if (!e) return;
    e.rsvps[me.id] = { answer, headcount: Math.max(0, Math.min(12, headcount)) };
  });
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/events");
  revalidatePath("/");
}

export async function respondToAssignment(eventId: string, activityId: string, accept: boolean, reason?: string) {
  const me = await requireMember();
  await mutateDb((db) => {
    const e = db.events.find((x) => x.id === eventId);
    const a = e?.activities.find((x) => x.id === activityId);
    const mine = a?.assignees.find((x) => x.memberId === me.id);
    if (!mine) return;
    mine.status = accept ? "accepted" : "declined";
    mine.reason = accept ? undefined : reason?.trim() || "No reason given";
  });
  revalidatePath(`/events/${eventId}`);
}

export async function toggleTask(eventId: string, activityId: string, taskId: string) {
  const me = await requireMember();
  await mutateDb((db) => {
    const e = db.events.find((x) => x.id === eventId);
    const a = e?.activities.find((x) => x.id === activityId);
    const t = a?.tasks.find((x) => x.id === taskId);
    if (!t) return;
    const assigned = a!.assignees.some((x) => x.memberId === me.id) || me.role === "admin";
    if (!assigned) return;
    t.done = !t.done;
  });
  revalidatePath(`/events/${eventId}`);
}

export async function assignMember(eventId: string, activityId: string, memberId: string) {
  const admin = await requireAdmin();
  await mutateDb((db) => {
    const e = db.events.find((x) => x.id === eventId);
    const a = e?.activities.find((x) => x.id === activityId);
    if (!a || a.assignees.some((x) => x.memberId === memberId)) return;
    a.assignees.push({ memberId, status: "invited" });
    db.notifications.unshift({
      id: newId("n"), memberId,
      text: `You've been assigned to “${a.title}” for ${e!.title}`,
      href: `/events/${eventId}`, createdAt: now(), read: false,
    });
    audit(db, admin.id, "activity.assign", `Assigned ${memberId} to ${a.title}`);
  });
  revalidatePath(`/events/${eventId}`);
}

// ── Polls ─────────────────────────────────────────────────────────
export async function votePoll(pollId: string, optionIds: string[]) {
  const me = await requireMember();
  await mutateDb((db) => {
    const p = db.polls.find((x) => x.id === pollId);
    if (!p || new Date(p.deadline) < new Date("2026-07-07T12:00:00Z")) return;
    const valid = optionIds.filter((o) => p.options.some((x) => x.id === o));
    if (!valid.length) return;
    p.votes[me.id] = p.multi ? valid.slice(0, 2) : [valid[0]];
  });
  revalidatePath("/polls");
  revalidatePath("/");
}

// ── Admin ─────────────────────────────────────────────────────────
export async function approveMember(memberId: string, approve: boolean) {
  const admin = await requireAdmin();
  await mutateDb((db) => {
    const m = db.members.find((x) => x.id === memberId);
    if (!m || m.status !== "pending") return;
    m.status = approve ? "active" : "rejected";
    audit(db, admin.id, approve ? "member.approve" : "member.reject", `${approve ? "Approved" : "Rejected"} ${m.fullName}`);
    if (approve) {
      db.notifications.unshift({
        id: newId("n"), memberId, text: "Welcome to FamilyVerse! Your profile is now on the family tree 🎉", href: "/tree", createdAt: now(), read: false,
      });
    }
  });
  revalidatePath("/admin");
  revalidatePath("/tree");
  revalidatePath("/members");
}

export async function recordTxn(formData: FormData) {
  const admin = await requireAdmin();
  const fundId = String(formData.get("fundId") ?? "");
  const kind = String(formData.get("kind") ?? "contribution") as "contribution" | "expense";
  const amount = Math.abs(Number(formData.get("amount") ?? 0));
  if (!amount || Number.isNaN(amount)) return;
  await mutateDb((db) => {
    if (!db.funds.some((f) => f.id === fundId)) return;
    db.txns.unshift({
      id: newId("txn"), fundId, kind, amount,
      date: new Date().toISOString().slice(0, 10),
      memberId: kind === "contribution" ? String(formData.get("memberId") ?? "") || undefined : undefined,
      payee: kind === "expense" ? String(formData.get("payee") ?? "") || undefined : undefined,
      mode: (String(formData.get("mode") ?? "") || undefined) as "UPI" | "cash" | "bank" | undefined,
      category: String(formData.get("category") ?? "") || undefined,
      note: String(formData.get("note") ?? "") || undefined,
      recordedBy: admin.id,
    });
    audit(db, admin.id, "txn.record", `Recorded ${kind} of ₹${amount.toLocaleString("en-IN")}`);
  });
  revalidatePath("/funds");
  revalidatePath("/admin");
}

export async function reverseTxn(txnId: string) {
  const admin = await requireAdmin();
  await mutateDb((db) => {
    const t = db.txns.find((x) => x.id === txnId);
    if (!t || t.kind === "reversal") return;
    if (db.txns.some((x) => x.reversesTxnId === txnId)) return; // already reversed
    db.txns.unshift({
      id: newId("txn"), fundId: t.fundId, kind: "reversal", amount: t.amount,
      date: new Date().toISOString().slice(0, 10),
      memberId: t.memberId, payee: t.payee, category: t.category,
      note: `Reversal of: ${t.note ?? t.id}`, recordedBy: admin.id, reversesTxnId: t.id,
    });
    audit(db, admin.id, "txn.reverse", `Reversed ₹${t.amount.toLocaleString("en-IN")} (${t.kind})`);
  });
  revalidatePath("/funds");
  revalidatePath("/admin");
}

// ── Character generation (stubbed AI pipeline) ────────────────────
/**
 * Swap seam: replace the variant bump with a queued image-generation job
 * (photo upload -> API call -> cache the returned character image URL).
 */
export async function regenerateCharacter(memberId: string) {
  const me = await requireMember();
  if (me.id !== memberId && me.role !== "admin") return;
  await mutateDb((db) => {
    const m = db.members.find((x) => x.id === memberId);
    if (!m || m.regenerationsUsed >= m.regenerationCap) return;
    m.characterStatus = "generating";
  });
  revalidatePath(`/members/${memberId}`);
}

export async function finishCharacter(memberId: string, keep: boolean) {
  const me = await requireMember();
  if (me.id !== memberId && me.role !== "admin") return;
  await mutateDb((db) => {
    const m = db.members.find((x) => x.id === memberId);
    if (!m || m.characterStatus !== "generating") return;
    m.characterStatus = "ready";
    if (keep) {
      m.avatar.variant += 1;
      m.regenerationsUsed += 1;
    }
  });
  revalidatePath(`/members/${memberId}`);
  revalidatePath("/tree");
}

// ── Notifications ─────────────────────────────────────────────────
export async function markNotificationsRead() {
  const me = await requireMember();
  await mutateDb((db) => {
    for (const n of db.notifications) if (n.memberId === me.id) n.read = true;
  });
  revalidatePath("/", "layout");
}
