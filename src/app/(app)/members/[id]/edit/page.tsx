import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { addRelationship, updateProfile } from "@/lib/actions";
import { PixarAvatar } from "@/components/PixarAvatar";
import { Card, PageHeader, Pill } from "@/components/ui";
import { Field, inputCls, Notice, selectCls } from "@/components/forms";
import { childrenOf, parentsOf, spouseOf } from "@/lib/family";
import type { Visibility } from "@/lib/types";

export default async function EditMemberPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const me = await requireMember();
  const db = await readDb();
  const m = db.members.find((x) => x.id === id && x.status !== "rejected");
  if (!m) notFound();
  if (me.id !== m.id && me.role !== "admin") redirect(`/members/${id}`);

  const others = db.members
    .filter((x) => x.status === "active" && x.id !== m.id)
    .sort((a, b) => a.fullName.localeCompare(b.fullName));

  const linked = new Set([
    ...parentsOf(m.id, db.relationships),
    ...childrenOf(m.id, db.relationships),
    spouseOf(m.id, db.relationships) ?? "",
  ]);
  const myPendingRequests = db.relRequests.filter(
    (r) => r.status === "pending" && (r.from === m.id || r.to === m.id),
  );

  const visSelect = (name: string, value: Visibility) => (
    <select name={name} defaultValue={value} className={selectCls + " !py-1.5 !text-[13px]"} aria-label={`${name} visibility`}>
      <option value="family">Whole family</option>
      <option value="admins">Admins only</option>
      <option value="hidden">Hidden</option>
    </select>
  );

  const error = typeof sp.error === "string" ? sp.error : undefined;
  const success = sp.created ? "Profile created — fill in the rest whenever you like." :
    sp.linked ? "Family link added to the tree." :
    sp.requested ? "Link proposed — an admin will confirm it shortly." : undefined;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker={me.id === m.id ? "Your profile" : "Editing as admin"}
        title={`Edit · ${m.fullName}`}
        action={<Link href={`/members/${m.id}`} className="text-[13.5px] font-extrabold text-teal-deep hover:underline">← Back to profile</Link>}
      />

      <Notice error={error} success={success} />

      <form action={updateProfile.bind(null, m.id)} className="space-y-5">
        <Card>
          <div className="mb-4 flex items-center gap-4">
            <PixarAvatar member={m} size={64} />
            <div>
              <h2 className="font-display text-lg font-bold">The basics</h2>
              <p className="text-[13px] font-semibold text-ink-faint">
                Photo upload & crop arrives with the AI character pipeline — the character above stands in for now.
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2">
              <input name="fullName" defaultValue={m.fullName} required className={inputCls} />
            </Field>
            <Field label="Nickname" hint="what the family actually calls them">
              <input name="nickname" defaultValue={m.nickname} className={inputCls} />
            </Field>
            <Field label="Gender">
              <select name="gender" defaultValue={m.gender} className={selectCls}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </Field>
            <Field label="Date of birth">
              <input name="birthDate" type="date" defaultValue={m.birthDate} required className={inputCls} />
            </Field>
            <Field label="Date of passing" hint="only for late members">
              <input name="deathDate" type="date" defaultValue={m.deathDate} className={inputCls} />
            </Field>
            <Field label="Wedding anniversary">
              <input name="anniversary" type="date" defaultValue={m.anniversary} className={inputCls} />
            </Field>
            <Field label="Blood group">
              <select name="bloodGroup" defaultValue={m.bloodGroup ?? ""} className={selectCls}>
                <option value="">—</option>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </Field>
            <Field label="Short bio" className="sm:col-span-2">
              <textarea name="bio" defaultValue={m.bio} rows={3} className={inputCls + " resize-none"} />
            </Field>
          </div>
        </Card>

        <Card>
          <h2 className="mb-1 font-display text-lg font-bold">Contact & whereabouts</h2>
          <p className="mb-4 text-[13px] font-semibold text-ink-faint">
            You choose who sees the sensitive ones — whole family, admins only, or hidden.
          </p>
          <div className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
              <Field label="Phone"><input name="phone" type="tel" defaultValue={m.phone} className={inputCls} /></Field>
              <Field label="Visible to">{visSelect("privacyPhone", m.privacy.phone)}</Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
              <Field label="Current address"><input name="address" defaultValue={m.address} className={inputCls} /></Field>
              <Field label="Visible to">{visSelect("privacyAddress", m.privacy.address)}</Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Job title"><input name="jobTitle" defaultValue={m.jobTitle} className={inputCls} /></Field>
                <Field label="Company / organisation"><input name="company" defaultValue={m.company} className={inputCls} /></Field>
              </div>
              <Field label="Visible to">{visSelect("privacyJob", m.privacy.job)}</Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email"><input name="email" type="email" defaultValue={m.email} className={inputCls} /></Field>
              <Field label="Hometown"><input name="hometown" defaultValue={m.hometown} className={inputCls} /></Field>
            </div>
          </div>
        </Card>

        {me.role === "admin" && (
          <Card tone="coral">
            <h2 className="mb-3 font-display text-lg font-bold">Admin controls</h2>
            <Field label="Role" hint="viewers get read-mostly access" className="max-w-60">
              <select name="role" defaultValue={m.role} className={selectCls}>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            </Field>
          </Card>
        )}

        <button className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-coral px-6 py-3 font-display text-base font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep">
          Save profile
        </button>
      </form>

      {/* Relationship mapping */}
      <Card tone="sky" className="mt-8">
        <h2 className="mb-1 font-display text-lg font-bold">Map a family link</h2>
        <p className="mb-4 text-[13px] font-semibold text-ink-soft">
          {me.role === "admin"
            ? "As admin, links you add go straight onto the tree."
            : "Your proposed links are checked by an admin before they appear on the tree."}
          {" "}Impossible links (loops, third parents, double partners) are stopped automatically.
        </p>
        <form action={addRelationship.bind(null, m.id)} className="grid gap-3 sm:grid-cols-[220px_minmax(0,1fr)_auto]">
          <Field label={`${m.nickname ?? m.fullName.split(" ")[0]} is…`}>
            <select name="kind" required className={selectCls} defaultValue="">
              <option value="" disabled>Choose…</option>
              <option value="spouse-of">💑 partner of</option>
              <option value="parent-of">👶 parent of</option>
              <option value="child-of">👪 child of</option>
              <option value="adopted-child-of">💛 adopted child of</option>
              <option value="step-child-of">🪜 step-child of</option>
            </select>
          </Field>
          <Field label="Person">
            <select name="target" required className={selectCls} defaultValue="">
              <option value="" disabled>Pick a family member…</option>
              {others.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.fullName}{linked.has(o.id) ? " (already linked)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <div className="self-end">
            <button className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-teal px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
              {me.role === "admin" ? "Add link" : "Propose link"}
            </button>
          </div>
        </form>

        {myPendingRequests.length > 0 && (
          <div className="mt-4 space-y-1.5 border-t-2 border-sky-deep/40 pt-3">
            {myPendingRequests.map((r) => {
              const other = db.members.find((x) => x.id === (r.from === m.id ? r.to : r.from));
              return (
                <div key={r.id} className="flex items-center gap-2 text-[13px] font-bold text-ink-soft">
                  <Pill tone="amber">Pending</Pill>
                  <span>{r.type === "spouse" ? "Partner" : r.type} link with {other?.fullName ?? "?"} — waiting for an admin</span>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
