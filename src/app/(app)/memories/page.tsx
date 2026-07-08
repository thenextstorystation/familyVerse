import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { createAlbum } from "@/lib/actions";
import { PageHeader } from "@/components/ui";
import { Field, inputCls, Notice, selectCls } from "@/components/forms";
import { fmtDate } from "@/lib/format";

export default async function MemoriesPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireMember();
  const sp = await searchParams;
  const db = await readDb();
  const byId = new Map(db.members.map((m) => [m.id, m]));

  return (
    <div>
      <PageHeader kicker="The family shoebox of photos" title="Memories" />
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {db.albums.map((a, i) => {
          const photos = db.photos.filter((p) => p.albumId === a.id);
          const cover = photos[0];
          const event = a.eventId ? db.events.find((e) => e.id === a.eventId) : null;
          return (
            <Link
              key={a.id}
              href={`/memories/${a.id}`}
              className="animate-pop group block overflow-hidden rounded-blob border-2 border-cream-deep bg-card shadow-puff transition-all hover:-translate-y-1 hover:shadow-puff-lg"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="relative h-40 overflow-hidden" style={{ background: `linear-gradient(120deg, hsl(${a.hue} 80% 84%), hsl(${(a.hue + 45) % 360} 75% 88%))` }}>
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/photos/${cover.id}`}
                    alt={cover.caption ?? a.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-4xl" aria-hidden>📷</div>
                )}
                <span className="absolute bottom-2 right-2 rounded-full bg-ink/70 px-2.5 py-0.5 text-[11.5px] font-black text-cream">
                  {photos.length} {photos.length === 1 ? "photo" : "photos"}
                </span>
              </div>
              <div className="p-4">
                <h2 className="font-display text-lg font-extrabold leading-tight">{a.title}</h2>
                {a.description && <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold text-ink-soft">{a.description}</p>}
                <p className="mt-1.5 text-[11.5px] font-bold text-ink-faint">
                  {event ? `📅 ${event.title}` : `Started by ${byId.get(a.createdBy)?.nickname ?? "?"} · ${fmtDate(a.createdAt)}`}
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      {me.role !== "viewer" && (
        <details className="mt-8 rounded-blob border-2 border-dashed border-teal/50 bg-teal-soft/40 px-5 py-4">
          <summary className="cursor-pointer font-display text-[15px] font-bold text-teal-deep">+ Start an album</summary>
          <form action={createAlbum} className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Title"><input name="title" required className={inputCls} placeholder="e.g. Wayanad 2027" /></Field>
            <Field label="Link an event" hint="optional">
              <select name="eventId" className={selectCls} defaultValue="">
                <option value="">No event</option>
                {db.events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
              </select>
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <input name="description" className={inputCls} placeholder="What's this album about?" />
            </Field>
            <div className="sm:col-span-2">
              <button className="cursor-pointer rounded-2xl bg-teal px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
                Create album
              </button>
            </div>
          </form>
        </details>
      )}
    </div>
  );
}
