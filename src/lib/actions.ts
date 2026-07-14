"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { mutateDb, newId, readDb } from "./store";
import { authMode } from "./auth-config";
import { requireAdmin, requireMember, SESSION_COOKIE } from "./session";
import { validateRelationship } from "./family";
import type { AvatarSpec, Db, Member, ReactionKind, RelationshipType, RsvpAnswer, Visibility } from "./types";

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

// ── Profiles ──────────────────────────────────────────────────────
function hashStr(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

function makeAvatarSpec(name: string, birthDate: string, deceased: boolean): AvatarSpec {
  const h = hashStr(name + birthDate);
  const age = new Date("2026-07-07").getFullYear() - new Date(birthDate || "1980-01-01").getFullYear();
  return {
    skin: h % 5,
    hairStyle: (h >>> 2) % 5,
    hairColor: (h >>> 5) % 5,
    glasses: (h >>> 8) % 4 === 0,
    facialHair: (h >>> 10) % 3 === 0,
    elder: age >= 60 || deceased,
    child: age < 13 && !deceased,
    variant: 0,
  };
}

function readProfileFields(fd: FormData) {
  const s = (k: string) => String(fd.get(k) ?? "").trim() || undefined;
  const vis = (k: string): Visibility => {
    const v = String(fd.get(k) ?? "family");
    return v === "admins" || v === "hidden" ? v : "family";
  };
  return {
    fullName: s("fullName"),
    nickname: s("nickname"),
    gender: (s("gender") === "female" ? "female" : "male") as "male" | "female",
    birthDate: s("birthDate"),
    deathDate: s("deathDate"),
    anniversary: s("anniversary"),
    hometown: s("hometown"),
    address: s("address"),
    jobTitle: s("jobTitle"),
    company: s("company"),
    phone: s("phone"),
    email: s("email"),
    bloodGroup: s("bloodGroup"),
    bio: s("bio"),
    privacy: { phone: vis("privacyPhone"), address: vis("privacyAddress"), job: vis("privacyJob") },
  };
}

export async function updateProfile(memberId: string, formData: FormData) {
  const me = await requireMember();
  if (me.id !== memberId && me.role !== "admin") return;
  const f = readProfileFields(formData);
  if (!f.fullName || !f.birthDate) redirect(`/members/${memberId}/edit?error=${encodeURIComponent("Name and date of birth are required.")}`);
  await mutateDb((db) => {
    const m = db.members.find((x) => x.id === memberId);
    if (!m) return;
    Object.assign(m, f);
    if (me.role === "admin") {
      const role = String(formData.get("role") ?? "");
      if (role === "admin" || role === "member" || role === "viewer") m.role = role;
    }
    audit(db, me.id, "profile.update", `Updated ${m.fullName}'s profile`);
  });
  revalidatePath(`/members/${memberId}`);
  revalidatePath("/members");
  redirect(`/members/${memberId}`);
}

export async function createProfile(formData: FormData) {
  const admin = await requireAdmin();
  const f = readProfileFields(formData);
  if (!f.fullName || !f.birthDate) redirect(`/members/new?error=${encodeURIComponent("Name and date of birth are required.")}`);
  const id = newId("m");
  await mutateDb((db) => {
    const member: Member = {
      id,
      ...f,
      fullName: f.fullName!,
      birthDate: f.birthDate!,
      role: "member",
      status: "active",
      avatar: makeAvatarSpec(f.fullName!, f.birthDate!, Boolean(f.deathDate)),
      characterStatus: "ready",
      regenerationsUsed: 0,
      regenerationCap: 3,
      joinedAt: now(),
    };
    db.members.push(member);
    audit(db, admin.id, "member.create", `Created a profile for ${member.fullName}`);
  });
  revalidatePath("/members");
  revalidatePath("/tree");
  redirect(`/members/${id}/edit?created=1`);
}

// ── Relationship mapping ──────────────────────────────────────────
export async function addRelationship(memberId: string, formData: FormData) {
  const me = await requireMember();
  if (me.role === "viewer" && me.id !== memberId) return;
  const target = String(formData.get("target") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const back = `/members/${memberId}/edit`;

  // translate the human phrasing into a canonical edge
  let from = memberId, to = target, type: RelationshipType = "parent";
  if (kind === "parent-of") { from = memberId; to = target; type = "parent"; }
  else if (kind === "child-of") { from = target; to = memberId; type = "parent"; }
  else if (kind === "adopted-child-of") { from = target; to = memberId; type = "adopted"; }
  else if (kind === "step-child-of") { from = target; to = memberId; type = "step"; }
  else if (kind === "spouse-of") { from = memberId; to = target; type = "spouse"; }
  else redirect(`${back}?error=${encodeURIComponent("Pick a relationship type.")}`);

  const db0 = await readDb();
  if (!db0.members.some((m) => m.id === target && m.status === "active"))
    redirect(`${back}?error=${encodeURIComponent("Pick a person to link.")}`);
  const check = validateRelationship(from, to, type, db0.relationships);
  if (!check.ok) redirect(`${back}?error=${encodeURIComponent(check.reason)}`);

  const isAdmin = me.role === "admin";
  await mutateDb((db) => {
    if (isAdmin) {
      db.relationships.push({ id: newId("rel"), from, to, type });
      audit(db, me.id, "relationship.add", `Linked ${from} → ${to} (${type})`);
    } else {
      db.relRequests.push({ id: newId("rr"), from, to, type, requestedBy: me.id, requestedAt: now(), status: "pending" });
      for (const admin of db.members.filter((m) => m.role === "admin" && m.status === "active")) {
        db.notifications.unshift({
          id: newId("n"), memberId: admin.id,
          text: `${me.fullName} proposed a new family link — needs your approval`,
          href: "/admin", createdAt: now(), read: false,
        });
      }
    }
  });
  revalidatePath("/tree");
  revalidatePath(`/members/${memberId}`);
  redirect(`${back}?${isAdmin ? "linked=1" : "requested=1"}`);
}

export async function resolveRelationshipRequest(requestId: string, approve: boolean) {
  const admin = await requireAdmin();
  await mutateDb((db) => {
    const r = db.relRequests.find((x) => x.id === requestId);
    if (!r || r.status !== "pending") return;
    if (approve) {
      const check = validateRelationship(r.from, r.to, r.type, db.relationships);
      if (check.ok) db.relationships.push({ id: newId("rel"), from: r.from, to: r.to, type: r.type });
    }
    r.status = approve ? "approved" : "rejected";
    audit(db, admin.id, "relationship.review", `${approve ? "Approved" : "Rejected"} link ${r.from} → ${r.to}`);
    db.notifications.unshift({
      id: newId("n"), memberId: r.requestedBy,
      text: approve ? "Your family link was approved — the tree is updated 🌳" : "Your proposed family link was declined by an admin",
      href: "/tree", createdAt: now(), read: false,
    });
  });
  revalidatePath("/admin");
  revalidatePath("/tree");
}

// ── Admin creation flows ──────────────────────────────────────────
function notifyEveryone(db: Db, exceptId: string, text: string, href: string) {
  for (const m of db.members) {
    if (m.status !== "active" || m.deathDate || m.id === exceptId) continue;
    db.notifications.unshift({ id: newId("n"), memberId: m.id, text, href, createdAt: now(), read: false });
  }
}

export async function createEvent(formData: FormData) {
  const admin = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  const start = String(formData.get("start") ?? "");
  if (!title || !start) redirect(`/events/new?error=${encodeURIComponent("A title and date/time are required.")}`);
  const id = newId("ev");
  await mutateDb((db) => {
    db.events.push({
      id,
      title,
      description: String(formData.get("description") ?? "").trim(),
      start: new Date(start).toISOString(),
      location: String(formData.get("location") ?? "").trim() || "To be decided",
      mapUrl: String(formData.get("mapUrl") ?? "").trim() || undefined,
      hue: hashStr(title) % 360,
      isGetTogether: formData.get("isGetTogether") === "on",
      fundId: String(formData.get("fundId") ?? "") || undefined,
      rsvps: {},
      schedule: [],
      activities: [],
      createdBy: admin.id,
    });
    notifyEveryone(db, admin.id, `New event: ${title} — RSVP now!`, `/events/${id}`);
    audit(db, admin.id, "event.create", `Created event “${title}”`);
  });
  revalidatePath("/events");
  revalidatePath("/");
  redirect(`/events/${id}`);
}

export async function addActivity(eventId: string, formData: FormData) {
  const admin = await requireAdmin();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  await mutateDb((db) => {
    const e = db.events.find((x) => x.id === eventId);
    if (!e) return;
    e.activities.push({
      id: newId("act"),
      title,
      description: String(formData.get("description") ?? "").trim(),
      timeSlot: String(formData.get("timeSlot") ?? "").trim() || "All day",
      needed: Math.max(1, Math.min(20, Number(formData.get("needed") ?? 1) || 1)),
      assignees: [],
      tasks: String(formData.get("tasks") ?? "")
        .split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 12)
        .map((label) => ({ id: newId("t"), label, done: false })),
    });
    audit(db, admin.id, "activity.create", `Added activity “${title}” to ${e.title}`);
  });
  revalidatePath(`/events/${eventId}`);
}

export async function addScheduleItem(eventId: string, formData: FormData) {
  await requireAdmin();
  const time = String(formData.get("time") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  if (!time || !title) return;
  await mutateDb((db) => {
    const e = db.events.find((x) => x.id === eventId);
    if (!e) return;
    e.schedule.push({ time, title, detail: String(formData.get("detail") ?? "").trim() || undefined });
    e.schedule.sort((a, b) => a.time.localeCompare(b.time));
  });
  revalidatePath(`/events/${eventId}`);
}

export async function createPoll(formData: FormData) {
  const admin = await requireAdmin();
  const question = String(formData.get("question") ?? "").trim();
  const options = String(formData.get("options") ?? "")
    .split("\n").map((o) => o.trim()).filter(Boolean).slice(0, 6);
  const deadline = String(formData.get("deadline") ?? "");
  if (!question || options.length < 2 || !deadline)
    redirect(`/polls/new?error=${encodeURIComponent("A question, at least two options and a deadline are required.")}`);
  await mutateDb((db) => {
    db.polls.unshift({
      id: newId("poll"),
      question,
      options: options.map((label, i) => ({ id: `opt_${i}_${newId("o")}`, label })),
      multi: formData.get("multi") === "on",
      deadline: new Date(deadline).toISOString(),
      votes: {},
      createdBy: admin.id,
    });
    notifyEveryone(db, admin.id, `New poll: ${question}`, "/polls");
    audit(db, admin.id, "poll.create", `Created poll “${question}”`);
  });
  revalidatePath("/polls");
  revalidatePath("/");
  redirect("/polls");
}

export async function createPage(formData: FormData) {
  const admin = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect(`/pages?error=${encodeURIComponent("The page needs a name.")}`);
  const members = formData.getAll("members").map(String);
  const id = newId("pg");
  await mutateDb((db) => {
    db.pages.push({
      id,
      name,
      description: String(formData.get("description") ?? "").trim(),
      members: [...new Set([admin.id, ...members])],
      hue: hashStr(name) % 360,
    });
    audit(db, admin.id, "page.create", `Created page “${name}”`);
  });
  revalidatePath("/pages");
  redirect(`/pages/${id}`);
}

// ── Invites ───────────────────────────────────────────────────────
export async function createInvite() {
  const admin = await requireAdmin();
  await mutateDb((db) => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    db.invites.unshift({ id: newId("inv"), code, createdBy: admin.id, createdAt: now() });
    audit(db, admin.id, "invite.create", `Generated invite ${code}`);
  });
  revalidatePath("/admin");
}

export async function joinWithInvite(code: string, formData: FormData) {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const birthDate = String(formData.get("birthDate") ?? "");
  if (!fullName || !birthDate)
    redirect(`/join/${code}?error=${encodeURIComponent("Your name and date of birth are required.")}`);

  // Clerk mode: the invite must be completed while signed in to Clerk — the
  // pending profile is created with the Clerk user id + email so approval
  // grants that account access.
  let clerkUserId: string | undefined;
  let clerkEmail: string | undefined;
  if (authMode() === "clerk") {
    const { auth, currentUser } = await import("@clerk/nextjs/server");
    const { userId } = await auth();
    if (!userId)
      redirect(`/join/${code}?error=${encodeURIComponent("Please sign in first, then open your invite link again.")}`);
    const db = await readDb();
    if (db.members.some((m) => m.clerkUserId === userId))
      redirect(`/join/${code}?error=${encodeURIComponent("This account is already linked to a family profile.")}`);
    const user = await currentUser();
    clerkUserId = userId;
    clerkEmail =
      user?.primaryEmailAddress?.emailAddress.toLowerCase() ??
      user?.emailAddresses[0]?.emailAddress.toLowerCase();
  }

  const id = newId("m");
  const ok = await mutateDb((db) => {
    const invite = db.invites.find((i) => i.code === code && !i.usedBy);
    if (!invite) return false;
    invite.usedBy = id;
    db.members.push({
      id,
      clerkUserId,
      fullName,
      gender: String(formData.get("gender")) === "female" ? "female" : "male",
      birthDate,
      email: clerkEmail ?? (String(formData.get("email") ?? "").trim() || undefined),
      bio: String(formData.get("bio") ?? "").trim() || undefined,
      role: "member",
      status: "pending",
      privacy: { phone: "family", address: "family", job: "family" },
      avatar: makeAvatarSpec(fullName, birthDate, false),
      characterStatus: "ready",
      regenerationsUsed: 0,
      regenerationCap: 3,
      joinedAt: now(),
    });
    for (const admin of db.members.filter((m) => m.role === "admin" && m.status === "active")) {
      db.notifications.unshift({
        id: newId("n"), memberId: admin.id,
        text: `${fullName} signed up with an invite — approval needed`,
        href: "/admin", createdAt: now(), read: false,
      });
    }
    return true;
  });
  if (!ok) redirect(`/join/${code}?error=${encodeURIComponent("That invite link isn't valid anymore — ask the family admin for a fresh one.")}`);
  revalidatePath("/admin");
  redirect(`/join/${code}?done=1`);
}

// ── Memories ──────────────────────────────────────────────────────
export async function createAlbum(formData: FormData) {
  const me = await requireMember();
  if (me.role === "viewer") return;
  const title = String(formData.get("title") ?? "").trim();
  if (!title) redirect(`/memories?error=${encodeURIComponent("The album needs a title.")}`);
  const id = newId("alb");
  await mutateDb((db) => {
    db.albums.unshift({
      id,
      title,
      description: String(formData.get("description") ?? "").trim() || undefined,
      eventId: String(formData.get("eventId") ?? "") || undefined,
      hue: hashStr(title) % 360,
      createdBy: me.id,
      createdAt: now(),
    });
    audit(db, me.id, "album.create", `Created album “${title}”`);
  });
  revalidatePath("/memories");
  redirect(`/memories/${id}`);
}

export async function tagPhoto(photoId: string, formData: FormData) {
  const me = await requireMember();
  if (me.role === "viewer") return;
  const memberId = String(formData.get("memberId") ?? "");
  let albumId: string | undefined;
  await mutateDb((db) => {
    const p = db.photos.find((x) => x.id === photoId);
    if (!p || !db.members.some((m) => m.id === memberId && m.status === "active")) return;
    if (!p.tagged.includes(memberId)) p.tagged.push(memberId);
    albumId = p.albumId;
  });
  if (albumId) revalidatePath(`/memories/${albumId}`);
}

export async function untagPhoto(photoId: string, memberId: string) {
  const me = await requireMember();
  // you can untag yourself; uploader and admins can untag anyone
  let albumId: string | undefined;
  await mutateDb((db) => {
    const p = db.photos.find((x) => x.id === photoId);
    if (!p) return;
    const allowed = me.role === "admin" || p.uploadedBy === me.id || memberId === me.id;
    if (!allowed) return;
    p.tagged = p.tagged.filter((t) => t !== memberId);
    albumId = p.albumId;
  });
  if (albumId) revalidatePath(`/memories/${albumId}`);
}

export async function deletePhoto(photoId: string) {
  const me = await requireMember();
  let albumId: string | undefined;
  await mutateDb((db) => {
    const p = db.photos.find((x) => x.id === photoId);
    if (!p) return;
    if (me.role !== "admin" && p.uploadedBy !== me.id) return;
    db.photos = db.photos.filter((x) => x.id !== photoId);
    albumId = p.albumId;
    audit(db, me.id, "photo.delete", `Removed a photo from album ${albumId}`);
  });
  if (albumId) revalidatePath(`/memories/${albumId}`);
}

// ── Notifications ─────────────────────────────────────────────────
export async function markNotificationsRead() {
  const me = await requireMember();
  await mutateDb((db) => {
    for (const n of db.notifications) if (n.memberId === me.id) n.read = true;
  });
  revalidatePath("/", "layout");
}
