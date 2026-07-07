import Link from "next/link";
import { redirect } from "next/navigation";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { approveMember, createInvite, resolveRelationshipRequest } from "@/lib/actions";
import { PixarAvatar } from "@/components/PixarAvatar";
import { Card, EmptyState, MemberChip, PageHeader, Pill } from "@/components/ui";
import { fmtDate, fmtDateTime, inr, timeAgo, TODAY } from "@/lib/format";

export default async function AdminPage() {
  const me = await requireMember();
  if (me.role !== "admin") redirect("/");
  const db = await readDb();

  const pending = db.members.filter((m) => m.status === "pending");
  const active = db.members.filter((m) => m.status === "active");
  const living = active.filter((m) => !m.deathDate);
  const upcoming = db.events.filter((e) => new Date(e.start) >= TODAY).sort((a, b) => a.start.localeCompare(b.start));
  const openPolls = db.polls.filter((p) => new Date(p.deadline) >= TODAY);

  const fundBalances = db.funds.map((f) => {
    const txns = db.txns.filter((t) => t.fundId === f.id);
    const reversed = new Set(txns.filter((t) => t.kind === "reversal").map((t) => t.reversesTxnId));
    const inn = txns.filter((t) => t.kind === "contribution" && !reversed.has(t.id)).reduce((s, t) => s + t.amount, 0);
    const out = txns.filter((t) => t.kind === "expense" && !reversed.has(t.id)).reduce((s, t) => s + t.amount, 0);
    return { fund: f, balance: f.openingBalance + inn - out };
  });

  const stats = [
    { label: "Family members", value: String(active.length), sub: `${living.length} living`, tone: "teal" as const },
    { label: "Pending approval", value: String(pending.length), sub: pending.length ? "action needed" : "all clear", tone: "coral" as const },
    { label: "Upcoming events", value: String(upcoming.length), sub: upcoming[0] ? fmtDate(upcoming[0].start) : "—", tone: "amber" as const },
    { label: "Open polls", value: String(openPolls.length), sub: "votes rolling in", tone: "sky" as const },
  ];

  const pendingRels = db.relRequests.filter((r) => r.status === "pending");
  const openInvites = db.invites.filter((i) => !i.usedBy).slice(0, 4);
  const byId = new Map(db.members.map((m) => [m.id, m]));
  const nameOf = (id: string) => byId.get(id)?.fullName ?? id;

  return (
    <div>
      <PageHeader
        kicker="Family coordinator HQ"
        title="Admin Dashboard"
        action={
          <div className="flex flex-wrap gap-2">
            {[
              { href: "/events/new", label: "+ Event" },
              { href: "/polls/new", label: "+ Poll" },
              { href: "/members/new", label: "+ Member" },
              { href: "/pages", label: "+ Page" },
            ].map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="rounded-2xl border-2 border-cream-deep bg-card px-3.5 py-2 text-[13.5px] font-extrabold text-teal-deep shadow-puff transition hover:-translate-y-0.5 hover:border-teal"
              >
                {a.label}
              </Link>
            ))}
          </div>
        }
      />

      {/* stat cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className="animate-pop rounded-blob border-2 border-cream-deep bg-card p-4 shadow-puff"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="text-[11px] font-black uppercase tracking-widest text-ink-faint">{s.label}</div>
            <div className="mt-1 font-display text-3xl font-extrabold tabular-nums">{s.value}</div>
            <div className="text-[12px] font-bold text-ink-faint">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Approval queue */}
        <Card tone="coral" className="lg:col-span-2">
          <h2 className="mb-3 font-display text-xl font-bold">Approval queue</h2>
          {pending.length === 0 ? (
            <EmptyState title="Nobody waiting 🎈" hint="New sign-ups from invite links will appear here for your yes/no." />
          ) : (
            <div className="space-y-3">
              {pending.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-card p-4 shadow-puff">
                  <PixarAvatar member={m} size={56} />
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-[16.5px] font-bold">{m.fullName}</div>
                    <div className="text-[13px] font-semibold text-ink-soft">{m.bio}</div>
                    <div className="mt-0.5 text-[11.5px] font-bold text-ink-faint">
                      Requested {timeAgo(m.joinedAt)} · {m.email ?? "no email"}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <form action={approveMember.bind(null, m.id, true)}>
                      <button className="cursor-pointer rounded-2xl bg-teal px-5 py-2 font-display text-[14.5px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
                        ✓ Approve
                      </button>
                    </form>
                    <form action={approveMember.bind(null, m.id, false)}>
                      <button className="cursor-pointer rounded-2xl border-2 border-coral/50 bg-card px-4 py-2 text-[14px] font-extrabold text-coral-deep shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-soft">
                        Reject
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Relationship requests */}
        {pendingRels.length > 0 && (
          <Card tone="sky" className="lg:col-span-2">
            <h2 className="mb-3 font-display text-xl font-bold">Proposed family links</h2>
            <div className="space-y-2.5">
              {pendingRels.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-card p-3.5 shadow-puff">
                  <span className="min-w-0 flex-1 text-[14px] font-extrabold text-ink-soft">
                    {nameOf(r.from)}
                    <span className="mx-1.5 font-black text-teal-deep">
                      {r.type === "spouse" ? "💑 partner of" : r.type === "adopted" ? "💛 adoptive parent of" : r.type === "step" ? "🪜 step-parent of" : "👪 parent of"}
                    </span>
                    {nameOf(r.to)}
                    <span className="block text-[12px] font-bold text-ink-faint">proposed by {nameOf(r.requestedBy)} · {timeAgo(r.requestedAt)}</span>
                  </span>
                  <div className="flex gap-2">
                    <form action={resolveRelationshipRequest.bind(null, r.id, true)}>
                      <button className="cursor-pointer rounded-2xl bg-teal px-4 py-1.5 font-display text-[13.5px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
                        ✓ Add to tree
                      </button>
                    </form>
                    <form action={resolveRelationshipRequest.bind(null, r.id, false)}>
                      <button className="cursor-pointer rounded-2xl border-2 border-coral/50 bg-card px-3.5 py-1.5 text-[13px] font-extrabold text-coral-deep shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-soft">
                        Decline
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Invites */}
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">Invite links</h2>
            <form action={createInvite}>
              <button className="cursor-pointer rounded-2xl bg-teal px-4 py-2 font-display text-[13.5px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
                + New invite link
              </button>
            </form>
          </div>
          {openInvites.length === 0 ? (
            <p className="text-sm font-semibold text-ink-faint">No open invites. Generate one and send it to a family member — links are single-use.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {openInvites.map((i) => (
                <div key={i.id} className="flex items-center justify-between gap-3 rounded-2xl bg-cream-deep/60 px-4 py-2.5">
                  <code className="text-[14px] font-black tracking-wider text-teal-deep">/join/{i.code}</code>
                  <span className="text-[11.5px] font-bold text-ink-faint">by {byId.get(i.createdBy)?.nickname ?? i.createdBy}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Funds snapshot */}
        <Card tone="amber">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Fund snapshot</h2>
            <Link href="/funds" className="text-[13px] font-extrabold text-amber-deep hover:underline">Ledgers →</Link>
          </div>
          <div className="space-y-2.5">
            {fundBalances.map(({ fund, balance }) => (
              <div key={fund.id} className="flex items-center justify-between rounded-2xl bg-card px-4 py-3 shadow-puff">
                <span className="text-[14px] font-extrabold">{fund.name}</span>
                <span className="font-display text-lg font-bold tabular-nums text-teal-deep">{inr(balance)}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Upcoming + get-together prep */}
        <Card tone="sky">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Event prep at a glance</h2>
            <Link href="/events" className="text-[13px] font-extrabold text-teal-deep hover:underline">Events →</Link>
          </div>
          <div className="space-y-3">
            {upcoming.map((e) => {
              const acts = e.activities;
              const tasks = acts.flatMap((a) => a.tasks);
              const done = tasks.filter((t) => t.done).length;
              const yes = Object.values(e.rsvps).filter((r) => r.answer === "yes").reduce((s, r) => s + r.headcount, 0);
              return (
                <Link key={e.id} href={`/events/${e.id}`} className="block rounded-2xl bg-card p-4 shadow-puff transition hover:-translate-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[15.5px] font-bold">{e.title}</span>
                    <Pill tone="neutral">{fmtDateTime(e.start)}</Pill>
                  </div>
                  <div className="mt-2 flex items-center gap-3 text-[12.5px] font-bold text-ink-faint">
                    <span>🙌 {yes} heads</span>
                    {tasks.length > 0 && <span>✓ {done}/{tasks.length} prep tasks</span>}
                    {acts.length > 0 && <span>🧩 {acts.length} activities</span>}
                  </div>
                  {tasks.length > 0 && (
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-cream-deep">
                      <div className="h-full rounded-full bg-gradient-to-r from-teal to-leaf transition-all" style={{ width: `${Math.round((done / tasks.length) * 100)}%` }} />
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </Card>

        {/* Audit trail */}
        <Card className="lg:col-span-2">
          <h2 className="mb-3 font-display text-lg font-bold">Audit trail</h2>
          <div className="space-y-1.5">
            {db.audit.slice(0, 8).map((a) => {
              const actor = db.members.find((m) => m.id === a.actor);
              return (
                <div key={a.id} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-cream-deep/50">
                  {actor && <MemberChip member={actor} size={26} href={false} />}
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink-soft">{a.detail}</span>
                  <span className="shrink-0 text-[11.5px] font-bold text-ink-faint">{timeAgo(a.at)}</span>
                </div>
              );
            })}
            {db.audit.length === 0 && <p className="text-sm font-semibold text-ink-faint">Nothing logged yet.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
