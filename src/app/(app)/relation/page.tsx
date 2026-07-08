import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { kinship } from "@/lib/kinship";
import { PixarAvatar } from "@/components/PixarAvatar";
import { Card, PageHeader, Pill } from "@/components/ui";
import { Field, selectCls } from "@/components/forms";
import { generations } from "@/lib/family";
import { GEN_COLORS } from "@/lib/format";

export default async function RelationPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireMember();
  const sp = await searchParams;
  const db = await readDb();
  const active = db.members
    .filter((m) => m.status === "active")
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  const byId = new Map(db.members.map((m) => [m.id, m]));
  const gens = generations(db.members, db.relationships);

  const aId = typeof sp.a === "string" && byId.has(sp.a) ? sp.a : me.id;
  const bId = typeof sp.b === "string" && byId.has(sp.b) ? sp.b : "";
  const a = byId.get(aId)!;
  const b = bId ? byId.get(bId) : undefined;
  const result = b ? kinship(aId, bId, db.members, db.relationships) : null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="The family riddle-solver"
        title="How are we related?"
        action={<Link href="/tree" className="text-[13.5px] font-extrabold text-teal-deep hover:underline">← Back to the tree</Link>}
      />

      <Card tone="sky">
        <form method="GET" className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)_auto] sm:items-end">
          <Field label="This person…">
            <select name="a" defaultValue={aId} className={selectCls}>
              {active.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}{m.id === me.id ? " (you)" : ""}</option>
              ))}
            </select>
          </Field>
          <div className="hidden justify-center pb-2.5 font-display text-xl font-bold text-ink-faint sm:flex" aria-hidden>→</div>
          <Field label="…is what to this person?">
            <select name="b" defaultValue={bId} className={selectCls}>
              <option value="" disabled>Pick someone…</option>
              {active.map((m) => (
                <option key={m.id} value={m.id}>{m.fullName}{m.id === me.id ? " (you)" : ""}</option>
              ))}
            </select>
          </Field>
          <button className="cursor-pointer rounded-2xl bg-coral px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep">
            Solve it
          </button>
        </form>
      </Card>

      {b && (
        <div className="animate-pop mt-6">
          {result ? (
            <Card className="text-center">
              <div className="mb-4 flex items-center justify-center gap-3">
                <PixarAvatar member={b} size={88} ring={GEN_COLORS[(gens.get(b.id) ?? 0) % GEN_COLORS.length]} className="animate-bob" />
              </div>
              <p className="text-[15px] font-bold text-ink-soft">
                <span className="font-display text-xl font-bold text-ink">{b.nickname ?? b.fullName}</span> is
              </p>
              <p className="font-display text-4xl font-extrabold tracking-tight text-coral-deep">
                {aId === me.id ? result.term : result.term.replace(/^your\b/, `${a.nickname ?? a.fullName.split(" ")[0]}'s`).replace(/\byourself\b/, "the same person")}
              </p>
              {result.malayalam && (
                <p className="mt-1 text-[15px] font-extrabold text-teal-deep">
                  {result.malayalam} <span className="font-bold text-ink-faint">— as the family would say it</span>
                </p>
              )}
              {result.viaMarriage && <div className="mt-2"><Pill tone="amber">Related by marriage 💍</Pill></div>}

              {result.path.length > 1 && (
                <div className="mt-6 border-t-2 border-cream-deep pt-5">
                  <div className="mb-3 text-[11px] font-black uppercase tracking-widest text-ink-faint">The path through the tree</div>
                  <div className="fv-scroll flex items-center justify-start gap-1 overflow-x-auto pb-2 sm:justify-center">
                    {result.path.map((id, i) => {
                      const m = byId.get(id);
                      if (!m) return null;
                      return (
                        <span key={id + i} className="flex items-center gap-1">
                          {i > 0 && <span className="font-display text-lg font-bold text-sky-deep" aria-hidden>→</span>}
                          <Link href={`/members/${m.id}`} className="flex min-w-16 flex-col items-center gap-1 transition hover:-translate-y-0.5">
                            <PixarAvatar member={m} size={48} ring={GEN_COLORS[(gens.get(m.id) ?? 0) % GEN_COLORS.length]} />
                            <span className="max-w-20 truncate text-[11px] font-extrabold text-ink-soft">{m.nickname ?? m.fullName.split(" ")[0]}</span>
                          </Link>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          ) : (
            <Card tone="amber" className="text-center">
              <p className="font-display text-xl font-bold">No path found on the tree (yet!)</p>
              <p className="mt-1 text-[14px] font-semibold text-ink-soft">
                Either the link hasn&apos;t been mapped, or this is one of those &quot;we met at a wedding in 1987&quot; connections.
                Map the missing relationship and try again.
              </p>
            </Card>
          )}
        </div>
      )}

      {!b && (
        <p className="mt-6 text-center text-[14px] font-semibold text-ink-faint">
          Settle the argument once and for all — pick two people and let the tree do the talking. 🌳
        </p>
      )}
    </div>
  );
}
