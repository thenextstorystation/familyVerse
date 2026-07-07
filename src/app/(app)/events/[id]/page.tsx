import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { addActivity, addScheduleItem } from "@/lib/actions";
import { Field, inputCls } from "@/components/forms";
import { PixarAvatar } from "@/components/PixarAvatar";
import { ActivityCard, RsvpControl } from "@/components/events-interactive";
import { Card, Pill } from "@/components/ui";
import { fmtDateTime, inr } from "@/lib/format";
import type { Member } from "@/lib/types";

export default async function EventDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireMember();
  const db = await readDb();
  const e = db.events.find((x) => x.id === id);
  if (!e) notFound();

  const membersById = Object.fromEntries(db.members.map((m) => [m.id, m])) as Record<string, Member>;
  const assignable = db.members.filter((m) => m.status === "active" && !m.deathDate);
  const groups: Array<{ key: "yes" | "maybe" | "no"; label: string; tone: "leaf" | "amber" | "coral" }> = [
    { key: "yes", label: "Going", tone: "leaf" },
    { key: "maybe", label: "Maybe", tone: "amber" },
    { key: "no", label: "Can't come", tone: "coral" },
  ];
  const totalHeads = Object.values(e.rsvps).filter((r) => r.answer === "yes").reduce((s, r) => s + r.headcount, 0);

  const fund = e.fundId ? db.funds.find((f) => f.id === e.fundId) : null;
  const fundTxns = fund ? db.txns.filter((t) => t.fundId === fund.id) : [];
  const collected = fundTxns.filter((t) => t.kind === "contribution").reduce((s, t) => s + t.amount, 0);
  const reversedIds = new Set(fundTxns.filter((t) => t.kind === "reversal").map((t) => t.reversesTxnId));
  const spent = fundTxns.filter((t) => t.kind === "expense" && !reversedIds.has(t.id)).reduce((s, t) => s + t.amount, 0);

  return (
    <div>
      {/* Hero */}
      <div
        className="mb-6 overflow-hidden rounded-blob border-2 border-cream-deep p-6 shadow-puff-lg sm:p-8"
        style={{ background: `linear-gradient(135deg, hsl(${e.hue} 92% 88%), hsl(${(e.hue + 45) % 360} 88% 91%))` }}
      >
        <div className="flex flex-wrap items-center gap-2">
          {e.isGetTogether && <Pill tone="coral">Get-together workspace</Pill>}
          <Pill tone="neutral">📅 {fmtDateTime(e.start)}</Pill>
          <Pill tone="neutral">📍 {e.location}</Pill>
          {e.mapUrl && (
            <a href={e.mapUrl} target="_blank" rel="noreferrer" className="text-[12px] font-black uppercase tracking-wide text-teal-deep underline">
              Map ↗
            </a>
          )}
        </div>
        <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">{e.title}</h1>
        <p className="mt-2 max-w-2xl text-[15.5px] font-semibold leading-relaxed text-ink-soft">{e.description}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          {/* Itinerary */}
          {(e.schedule.length > 0 || (me.role === "admin" && e.isGetTogether)) && (
            <Card>
              <h2 className="mb-4 font-display text-xl font-bold">The day&apos;s plan</h2>
              <ol className="relative space-y-0 border-l-3 border-dashed border-sky-deep pl-5">
                {e.schedule.map((s, i) => (
                  <li key={i} className="relative pb-5 last:pb-0">
                    <span className="absolute -left-[27px] top-0.5 grid h-4 w-4 place-items-center rounded-full border-2 border-teal bg-card" aria-hidden />
                    <div className="flex flex-wrap items-baseline gap-x-3">
                      <span className="font-display text-[15px] font-bold text-teal-deep tabular-nums">{s.time}</span>
                      <span className="text-[15.5px] font-extrabold">{s.title}</span>
                    </div>
                    {s.detail && <p className="mt-0.5 text-[13.5px] font-semibold text-ink-faint">{s.detail}</p>}
                  </li>
                ))}
              </ol>
              {me.role === "admin" && (
                <details className="mt-4 rounded-2xl border-2 border-dashed border-teal/40 bg-teal-soft/30 px-4 py-3">
                  <summary className="cursor-pointer text-[13.5px] font-extrabold text-teal-deep">+ Add to the schedule</summary>
                  <form action={addScheduleItem.bind(null, e.id)} className="mt-3 grid gap-3 sm:grid-cols-[110px_minmax(0,1fr)_auto]">
                    <Field label="Time"><input name="time" required placeholder="14:30" pattern="[0-2][0-9]:[0-5][0-9]" className={inputCls} /></Field>
                    <Field label="What"><input name="title" required placeholder="e.g. Cake cutting" className={inputCls} /></Field>
                    <div className="self-end">
                      <button className="cursor-pointer rounded-2xl bg-teal px-4 py-2.5 font-display text-[14px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">Add</button>
                    </div>
                  </form>
                </details>
              )}
            </Card>
          )}

          {/* Activities */}
          {e.isGetTogether && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-bold">Activities & duties</h2>
                {me.role === "admin" && <Pill tone="teal">You can assign people</Pill>}
              </div>
              <div className="space-y-4">
                {e.activities.map((a) => (
                  <ActivityCard key={a.id} event={e} activity={a} me={me} membersById={membersById} assignable={assignable} />
                ))}
              </div>
              {me.role === "admin" && (
                <details className="mt-4 rounded-blob border-2 border-dashed border-teal/50 bg-teal-soft/40 px-5 py-4">
                  <summary className="cursor-pointer font-display text-[15px] font-bold text-teal-deep">+ Add an activity</summary>
                  <form action={addActivity.bind(null, e.id)} className="mt-4 grid gap-3 sm:grid-cols-2">
                    <Field label="Title"><input name="title" required placeholder="e.g. Kids' games corner" className={inputCls} /></Field>
                    <Field label="Time slot"><input name="timeSlot" placeholder="e.g. 15:00 – 17:00" className={inputCls} /></Field>
                    <Field label="Description" className="sm:col-span-2">
                      <input name="description" placeholder="What this committee owns." className={inputCls} />
                    </Field>
                    <Field label="People needed"><input name="needed" type="number" min={1} max={20} defaultValue={2} className={inputCls} /></Field>
                    <Field label="Checklist" hint="one task per line" className="sm:col-span-2">
                      <textarea name="tasks" rows={3} className={inputCls + " resize-none"} placeholder={"Buy prizes\nPrint the quiz"} />
                    </Field>
                    <div className="sm:col-span-2">
                      <button className="cursor-pointer rounded-2xl bg-teal px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
                        Add activity
                      </button>
                    </div>
                  </form>
                </details>
              )}
            </section>
          )}
        </div>

        {/* Side */}
        <aside className="space-y-5">
          <RsvpControl event={e} me={me} />

          {fund && (
            <Card tone="amber">
              <h2 className="mb-2 font-display text-lg font-bold">Budget · {fund.name}</h2>
              <div className="space-y-1.5">
                {[
                  { label: "Collected", v: collected, color: "text-teal-deep" },
                  { label: "Spent", v: spent, color: "text-coral-deep" },
                  { label: "In hand", v: fund.openingBalance + collected - spent, color: "text-ink" },
                ].map((r) => (
                  <div key={r.label} className="flex items-baseline justify-between">
                    <span className="text-[12px] font-black uppercase tracking-widest text-ink-faint">{r.label}</span>
                    <span className={`font-display text-lg font-bold tabular-nums ${r.color}`}>{inr(r.v)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-card">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal to-leaf"
                  style={{ width: `${collected ? Math.min(100, Math.round((spent / collected) * 100)) : 0}%` }}
                  aria-hidden
                />
              </div>
              <Link href="/funds" className="mt-3 inline-block text-[13px] font-extrabold text-amber-deep hover:underline">
                Full ledger →
              </Link>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-display text-lg font-bold">
              Who&apos;s coming <span className="text-ink-faint">· {totalHeads} heads</span>
            </h2>
            <div className="space-y-3.5">
              {groups.map((g) => {
                const rows = Object.entries(e.rsvps).filter(([, r]) => r.answer === g.key);
                if (!rows.length) return null;
                return (
                  <div key={g.key}>
                    <div className="mb-1.5"><Pill tone={g.tone}>{g.label} · {rows.length}</Pill></div>
                    <div className="flex flex-wrap gap-1.5">
                      {rows.map(([mid, r]) => {
                        const m = membersById[mid];
                        return m ? (
                          <Link key={mid} href={`/members/${mid}`} title={`${m.fullName}${r.headcount > 1 ? ` +${r.headcount - 1}` : ""}`} className="relative transition hover:-translate-y-0.5">
                            <PixarAvatar member={m} size={40} />
                            {r.headcount > 1 && (
                              <span className="absolute -bottom-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-teal px-0.5 text-[9.5px] font-black text-white">
                                +{r.headcount - 1}
                              </span>
                            )}
                          </Link>
                        ) : null;
                      })}
                    </div>
                  </div>
                );
              })}
              {Object.keys(e.rsvps).length === 0 && <p className="text-sm font-semibold text-ink-faint">No RSVPs yet — be the first!</p>}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
