import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { PixarAvatar } from "@/components/PixarAvatar";
import { PageHeader, Pill } from "@/components/ui";
import { generations } from "@/lib/family";
import { ageOf, GEN_COLORS, GEN_NAMES } from "@/lib/format";

export default async function MembersPage() {
  const me = await requireMember();
  const db = await readDb();
  const gens = generations(db.members, db.relationships);
  const maxGen = Math.max(...gens.values());
  const active = db.members.filter((m) => m.status === "active");
  const pending = db.members.filter((m) => m.status === "pending");

  return (
    <div>
      <PageHeader
        kicker={`${active.length} members · ${active.filter((m) => !m.deathDate).length} living`}
        title="The Whole Family"
        action={
          me.role === "admin" && pending.length > 0 ? (
            <Link href="/admin" className="rounded-2xl border-2 border-amber bg-amber-soft px-4 py-2 text-sm font-extrabold text-amber-deep shadow-puff transition hover:-translate-y-0.5">
              ⏳ {pending.length} waiting for approval
            </Link>
          ) : undefined
        }
      />

      <div className="space-y-8">
        {Array.from({ length: maxGen + 1 }, (_, g) => {
          const row = active.filter((m) => gens.get(m.id) === g);
          if (!row.length) return null;
          return (
            <section key={g}>
              <div className="mb-3 flex items-center gap-2.5">
                <span className="h-4 w-4 rounded-full" style={{ background: GEN_COLORS[g % GEN_COLORS.length] }} aria-hidden />
                <h2 className="font-display text-xl font-bold">{GEN_NAMES[g] ?? `Generation ${g + 1}`}</h2>
                <span className="text-sm font-bold text-ink-faint">{row.length}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {row.map((m, i) => (
                  <Link
                    key={m.id}
                    href={`/members/${m.id}`}
                    className="animate-pop group flex flex-col items-center gap-2 rounded-blob border-2 border-cream-deep bg-card p-4 text-center shadow-puff transition-all hover:-translate-y-1 hover:border-teal hover:shadow-puff-lg"
                    style={{ animationDelay: `${Math.min(i * 40, 400)}ms` }}
                  >
                    <span className="transition-transform group-hover:scale-105 group-hover:animate-wiggle">
                      <PixarAvatar member={m} size={76} ring={GEN_COLORS[g % GEN_COLORS.length]} />
                    </span>
                    <span className="leading-tight">
                      <span className="block text-[14.5px] font-extrabold">{m.fullName}</span>
                      <span className="block text-[11.5px] font-bold text-ink-faint">
                        {m.deathDate
                          ? `${new Date(m.birthDate).getFullYear()} – ${new Date(m.deathDate).getFullYear()}`
                          : m.nickname ? `“${m.nickname}” · ${ageOf(m)}` : `${ageOf(m)} yrs`}
                      </span>
                    </span>
                    <span className="flex flex-wrap justify-center gap-1">
                      {m.role === "admin" && <Pill tone="coral">Admin</Pill>}
                      {m.deathDate && <Pill tone="amber">In memory</Pill>}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
