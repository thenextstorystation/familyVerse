import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { createPage } from "@/lib/actions";
import { PixarAvatar } from "@/components/PixarAvatar";
import { PageHeader, Pill } from "@/components/ui";
import { Field, inputCls, Notice } from "@/components/forms";

export default async function PagesIndex({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireMember();
  const sp = await searchParams;
  const db = await readDb();
  const membersById = new Map(db.members.map((m) => [m.id, m]));
  const assignable = db.members.filter((m) => m.status === "active" && !m.deathDate);

  return (
    <div>
      <PageHeader kicker="Corners of the family" title="Pages" />
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />

      <div className="grid gap-5 md:grid-cols-2">
        {db.pages.map((p, i) => {
          const mine = p.members.includes(me.id);
          const posts = db.posts.filter((x) => x.pageId === p.id);
          return (
            <Link
              key={p.id}
              href={`/pages/${p.id}`}
              className="animate-pop group block overflow-hidden rounded-blob border-2 border-cream-deep bg-card shadow-puff transition-all hover:-translate-y-1 hover:shadow-puff-lg"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="h-16" style={{ background: `linear-gradient(120deg, hsl(${p.hue} 80% 82%), hsl(${(p.hue + 50) % 360} 75% 88%))` }} />
              <div className="p-5 pt-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-extrabold">{p.name}</h2>
                  {mine && <Pill tone="teal">You&apos;re in</Pill>}
                </div>
                <p className="mt-1 line-clamp-2 text-[13.5px] font-semibold leading-relaxed text-ink-soft">{p.description}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="flex items-center">
                    {p.members.slice(0, 6).map((id, j) => {
                      const m = membersById.get(id);
                      return m ? (
                        <span key={id} className="-ml-2 first:ml-0" style={{ zIndex: 8 - j }}>
                          <PixarAvatar member={m} size={30} title={m.fullName} />
                        </span>
                      ) : null;
                    })}
                    <span className="ml-2 text-[12.5px] font-bold text-ink-faint">{p.members.length} {p.members.length === 1 ? "member" : "members"}</span>
                  </span>
                  <span className="text-[12.5px] font-bold text-ink-faint">{posts.length} {posts.length === 1 ? "post" : "posts"}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {me.role === "admin" && (
        <details className="mt-8 rounded-blob border-2 border-dashed border-teal/50 bg-teal-soft/40 px-5 py-4">
          <summary className="cursor-pointer font-display text-[15px] font-bold text-teal-deep">+ Create a page</summary>
          <form action={createPage} className="mt-4 grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name"><input name="name" required className={inputCls} placeholder="e.g. Bengaluru Batch" /></Field>
              <Field label="Description"><input name="description" className={inputCls} placeholder="Who is this corner for?" /></Field>
            </div>
            <Field label="Members">
              <div className="grid max-h-44 grid-cols-2 gap-1 overflow-auto rounded-xl border-2 border-cream-deep bg-card p-3 sm:grid-cols-3">
                {assignable.map((m) => (
                  <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-[13px] font-bold text-ink-soft hover:bg-teal-soft">
                    <input type="checkbox" name="members" value={m.id} defaultChecked={m.id === me.id} className="h-4 w-4 accent-[#14998c]" />
                    {m.nickname ?? m.fullName.split(" ")[0]}
                  </label>
                ))}
              </div>
            </Field>
            <div>
              <button className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-teal px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
                Create page
              </button>
            </div>
          </form>
        </details>
      )}
    </div>
  );
}
