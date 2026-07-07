import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { recordTxn, reverseTxn } from "@/lib/actions";
import { Card, MemberChip, PageHeader, Pill } from "@/components/ui";
import { fmtDate, inr } from "@/lib/format";
import type { Txn } from "@/lib/types";

export default async function FundsPage() {
  const me = await requireMember();
  const db = await readDb();
  const membersById = new Map(db.members.map((m) => [m.id, m]));
  const isAdmin = me.role === "admin";

  const fundStats = db.funds.map((f) => {
    const txns = db.txns.filter((t) => t.fundId === f.id);
    const reversedIds = new Set(txns.filter((t) => t.kind === "reversal").map((t) => t.reversesTxnId));
    const collected = txns.filter((t) => t.kind === "contribution" && !reversedIds.has(t.id)).reduce((s, t) => s + t.amount, 0);
    const spent = txns.filter((t) => t.kind === "expense" && !reversedIds.has(t.id)).reduce((s, t) => s + t.amount, 0);
    return { fund: f, txns, reversedIds, collected, spent, balance: f.openingBalance + collected - spent };
  });

  const myTotal = db.txns
    .filter((t) => t.kind === "contribution" && t.memberId === me.id)
    .reduce((s, t) => s + t.amount, 0);

  const signOf = (t: Txn) => (t.kind === "contribution" ? "+" : t.kind === "expense" ? "−" : "↩");

  return (
    <div>
      <PageHeader
        kicker="Every rupee, visible to everyone"
        title="Family Funds"
        action={
          <div className="rounded-2xl border-2 border-teal/40 bg-teal-soft px-4 py-2 text-right shadow-puff">
            <div className="text-[11px] font-black uppercase tracking-widest text-teal-deep">My contributions</div>
            <div className="font-display text-xl font-bold tabular-nums">{inr(myTotal)}</div>
          </div>
        }
      />

      <div className="space-y-8">
        {fundStats.map(({ fund, txns, reversedIds, collected, spent, balance }) => (
          <section key={fund.id}>
            <Card className="!p-0 overflow-hidden">
              {/* fund header */}
              <div className="flex flex-wrap items-end justify-between gap-4 bg-gradient-to-r from-amber-soft to-cream-deep/40 px-6 py-5">
                <div>
                  <h2 className="font-display text-2xl font-extrabold">{fund.name}</h2>
                  <p className="mt-0.5 max-w-md text-[13.5px] font-semibold text-ink-soft">{fund.purpose}</p>
                </div>
                <div className="flex gap-6">
                  {[
                    { label: "Opening", v: fund.openingBalance, cls: "text-ink-faint" },
                    { label: "Collected", v: collected, cls: "text-teal-deep" },
                    { label: "Spent", v: spent, cls: "text-coral-deep" },
                    { label: "Balance", v: balance, cls: "text-ink" },
                  ].map((s) => (
                    <div key={s.label} className="text-right">
                      <div className="text-[10.5px] font-black uppercase tracking-widest text-ink-faint">{s.label}</div>
                      <div className={`font-display text-lg font-bold tabular-nums ${s.cls}`}>{inr(s.v)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ledger */}
              <div className="fv-scroll overflow-x-auto px-2 py-2">
                <table className="w-full min-w-130 border-separate border-spacing-0">
                  <thead>
                    <tr>
                      {["When", "What", "Mode / Category", "Amount", isAdmin ? "" : null].filter((x) => x !== null).map((h) => (
                        <th key={h} className="px-4 py-2 text-left text-[10.5px] font-black uppercase tracking-widest text-ink-faint">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {txns.map((t) => {
                      const contributor = t.memberId ? membersById.get(t.memberId) : null;
                      const isReversed = reversedIds.has(t.id);
                      return (
                        <tr key={t.id} className={`${isReversed ? "opacity-45" : ""}`}>
                          <td className="border-t-2 border-cream-deep px-4 py-2.5 text-[13px] font-bold text-ink-faint whitespace-nowrap">{fmtDate(t.date)}</td>
                          <td className="border-t-2 border-cream-deep px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              {contributor ? (
                                <MemberChip member={contributor} size={28} />
                              ) : (
                                <span className="text-[14px] font-extrabold text-ink-soft">{t.payee}</span>
                              )}
                              {t.kind === "reversal" && <Pill tone="amber">Reversal</Pill>}
                              {isReversed && <Pill tone="neutral">Reversed</Pill>}
                            </div>
                            {t.note && <div className="mt-0.5 text-[12px] font-semibold text-ink-faint">{t.note}</div>}
                          </td>
                          <td className="border-t-2 border-cream-deep px-4 py-2.5 text-[12.5px] font-bold text-ink-faint">
                            {t.mode ?? t.category ?? "—"}
                          </td>
                          <td className={`border-t-2 border-cream-deep px-4 py-2.5 text-right font-display text-[15.5px] font-bold tabular-nums whitespace-nowrap ${
                            t.kind === "contribution" ? "text-teal-deep" : t.kind === "expense" ? "text-coral-deep" : "text-amber-deep"
                          }`}>
                            {signOf(t)} {inr(t.amount)}
                          </td>
                          {isAdmin && (
                            <td className="border-t-2 border-cream-deep px-2 py-2.5 text-right">
                              {t.kind !== "reversal" && !isReversed && (
                                <form action={reverseTxn.bind(null, t.id)}>
                                  <button className="cursor-pointer rounded-lg px-2 py-1 text-[11.5px] font-black uppercase tracking-wide text-ink-faint transition hover:bg-coral-soft hover:text-coral-deep" title="Record a reversal entry (nothing is ever deleted)">
                                    ↩ Reverse
                                  </button>
                                </form>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-cream-deep bg-cream/50 px-6 py-3">
                <p className="text-[12px] font-bold text-ink-faint">
                  Corrections are reversal entries — the ledger never forgets. ✍️
                </p>
                <a
                  href={`/api/funds/${fund.id}/export`}
                  className="rounded-xl border-2 border-cream-deep bg-card px-3.5 py-1.5 text-[12.5px] font-extrabold text-teal-deep shadow-puff transition hover:-translate-y-0.5"
                  download
                >
                  ⬇ Export CSV
                </a>
              </div>
            </Card>

            {/* admin: record txn */}
            {isAdmin && (
              <details className="mt-3 rounded-blob border-2 border-dashed border-teal/50 bg-teal-soft/40 px-5 py-4">
                <summary className="cursor-pointer font-display text-[15px] font-bold text-teal-deep">
                  + Record a transaction in {fund.name}
                </summary>
                <form action={recordTxn} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="fundId" value={fund.id} />
                  <label className="grid gap-1 text-[12px] font-black uppercase tracking-widest text-ink-faint">
                    Type
                    <select name="kind" className="rounded-xl border-2 border-cream-deep bg-card px-3 py-2 text-sm font-extrabold normal-case tracking-normal text-ink outline-none focus:border-teal">
                      <option value="contribution">Contribution (money in)</option>
                      <option value="expense">Expense (money out)</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-[12px] font-black uppercase tracking-widest text-ink-faint">
                    Amount (₹)
                    <input name="amount" type="number" min="1" required className="rounded-xl border-2 border-cream-deep bg-card px-3 py-2 text-sm font-extrabold normal-case tracking-normal text-ink outline-none focus:border-teal" />
                  </label>
                  <label className="grid gap-1 text-[12px] font-black uppercase tracking-widest text-ink-faint">
                    Contributor (if contribution)
                    <select name="memberId" className="rounded-xl border-2 border-cream-deep bg-card px-3 py-2 text-sm font-extrabold normal-case tracking-normal text-ink outline-none focus:border-teal">
                      <option value="">—</option>
                      {db.members.filter((m) => m.status === "active" && !m.deathDate).map((m) => (
                        <option key={m.id} value={m.id}>{m.fullName}</option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-[12px] font-black uppercase tracking-widest text-ink-faint">
                    Payee (if expense)
                    <input name="payee" className="rounded-xl border-2 border-cream-deep bg-card px-3 py-2 text-sm font-extrabold normal-case tracking-normal text-ink outline-none focus:border-teal" />
                  </label>
                  <label className="grid gap-1 text-[12px] font-black uppercase tracking-widest text-ink-faint">
                    Mode
                    <select name="mode" className="rounded-xl border-2 border-cream-deep bg-card px-3 py-2 text-sm font-extrabold normal-case tracking-normal text-ink outline-none focus:border-teal">
                      <option value="">—</option>
                      <option value="UPI">UPI</option>
                      <option value="cash">Cash</option>
                      <option value="bank">Bank</option>
                    </select>
                  </label>
                  <label className="grid gap-1 text-[12px] font-black uppercase tracking-widest text-ink-faint">
                    Category / note
                    <input name="note" placeholder="e.g. Flowers for pookkalam" className="rounded-xl border-2 border-cream-deep bg-card px-3 py-2 text-sm font-semibold normal-case tracking-normal text-ink outline-none placeholder:text-ink-faint focus:border-teal" />
                  </label>
                  <div className="sm:col-span-2">
                    <button className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-teal px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
                      Record it
                    </button>
                  </div>
                </form>
              </details>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
