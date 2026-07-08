import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { deletePhoto, tagPhoto, untagPhoto } from "@/lib/actions";
import { PixarAvatar } from "@/components/PixarAvatar";
import { EmptyState, Pill } from "@/components/ui";
import { Notice, selectCls } from "@/components/forms";
import { timeAgo } from "@/lib/format";

export default async function AlbumPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const me = await requireMember();
  const db = await readDb();
  const album = db.albums.find((a) => a.id === id);
  if (!album) notFound();

  const byId = new Map(db.members.map((m) => [m.id, m]));
  const photos = db.photos.filter((p) => p.albumId === album.id);
  const event = album.eventId ? db.events.find((e) => e.id === album.eventId) : null;
  const taggable = db.members.filter((m) => m.status === "active");
  const canPost = me.role !== "viewer";

  return (
    <div>
      <div
        className="mb-6 rounded-blob border-2 border-cream-deep p-6 shadow-puff sm:p-7"
        style={{ background: `linear-gradient(120deg, hsl(${album.hue} 85% 86%), hsl(${(album.hue + 45) % 360} 80% 90%))` }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/memories" className="text-[12.5px] font-black uppercase tracking-widest text-ink-soft hover:underline">← Memories</Link>
          {event && (
            <Link href={`/events/${event.id}`}><Pill tone="teal">📅 {event.title}</Pill></Link>
          )}
        </div>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">{album.title}</h1>
        {album.description && <p className="mt-1 max-w-2xl text-[15px] font-semibold text-ink-soft">{album.description}</p>}
      </div>

      <Notice
        error={typeof sp.error === "string" ? sp.error : undefined}
        success={sp.uploaded ? "Photo added to the album! 📸" : undefined}
      />

      {/* Upload */}
      {canPost && (
        <form
          action="/api/photos/upload"
          method="POST"
          encType="multipart/form-data"
          className="mb-6 flex flex-wrap items-end gap-3 rounded-blob border-2 border-dashed border-teal/50 bg-teal-soft/40 px-5 py-4"
        >
          <input type="hidden" name="albumId" value={album.id} />
          <label className="grid gap-1.5">
            <span className="text-[12px] font-black uppercase tracking-widest text-ink-faint">Add a photo</span>
            <input
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              required
              className="cursor-pointer text-[13.5px] font-bold text-ink-soft file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-card file:px-4 file:py-2 file:font-display file:text-[13.5px] file:font-bold file:text-teal-deep file:shadow-puff"
            />
          </label>
          <label className="grid min-w-52 flex-1 gap-1.5">
            <span className="text-[12px] font-black uppercase tracking-widest text-ink-faint">Caption</span>
            <input name="caption" placeholder="Who, where, and the inside joke" className="w-full rounded-xl border-2 border-cream-deep bg-card px-3.5 py-2 text-[14px] font-semibold outline-none placeholder:text-ink-faint focus:border-teal" />
          </label>
          <button className="cursor-pointer rounded-2xl bg-teal px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-teal-deep">
            Upload
          </button>
        </form>
      )}

      {photos.length === 0 && <EmptyState title="No photos yet" hint="The first upload sets the tone for the whole album. No pressure." />}

      <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5">
        {photos.map((p, i) => {
          const uploader = byId.get(p.uploadedBy);
          const canManage = me.role === "admin" || p.uploadedBy === me.id;
          const untagged = taggable.filter((m) => !p.tagged.includes(m.id));
          return (
            <figure
              key={p.id}
              className="animate-pop break-inside-avoid overflow-hidden rounded-blob border-2 border-cream-deep bg-card shadow-puff"
              style={{ animationDelay: `${Math.min(i * 50, 400)}ms` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/photos/${p.id}`} alt={p.caption ?? "Family photo"} className="w-full" loading="lazy" />
              <figcaption className="p-4">
                {p.caption && <p className="text-[14.5px] font-extrabold leading-snug">{p.caption}</p>}
                <p className="mt-0.5 text-[12px] font-bold text-ink-faint">
                  by {uploader?.nickname ?? uploader?.fullName ?? "?"} · {timeAgo(p.createdAt)}
                </p>

                {/* tags */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {p.tagged.map((tid) => {
                    const t = byId.get(tid);
                    if (!t) return null;
                    const canUntag = me.role === "admin" || p.uploadedBy === me.id || tid === me.id;
                    return (
                      <span key={tid} className="flex items-center gap-1 rounded-full border-2 border-sky-deep/40 bg-sky/60 py-0.5 pl-0.5 pr-2 text-[12px] font-extrabold text-ink-soft">
                        <PixarAvatar member={t} size={20} />
                        {t.nickname ?? t.fullName.split(" ")[0]}
                        {canUntag && (
                          <form action={untagPhoto.bind(null, p.id, tid)} className="inline">
                            <button className="ml-0.5 cursor-pointer text-ink-faint hover:text-coral-deep" aria-label={`Remove ${t.fullName} tag`}>✕</button>
                          </form>
                        )}
                      </span>
                    );
                  })}
                  {canPost && untagged.length > 0 && (
                    <form action={tagPhoto.bind(null, p.id)} className="inline">
                      <select
                        name="memberId"
                        className={selectCls + " !w-auto !rounded-full !border-dashed !py-0.5 !text-[12px]"}
                        defaultValue=""
                        aria-label="Tag someone in this photo"
                      >
                        <option value="" disabled>+ Tag</option>
                        {untagged.map((m) => (
                          <option key={m.id} value={m.id}>{m.nickname ?? m.fullName}</option>
                        ))}
                      </select>
                      <button className="ml-1.5 cursor-pointer rounded-full bg-teal px-2.5 py-0.5 text-[11.5px] font-black text-white">OK</button>
                    </form>
                  )}
                </div>

                {canManage && (
                  <form action={deletePhoto.bind(null, p.id)} className="mt-2 text-right">
                    <button className="cursor-pointer rounded-lg px-2 py-1 text-[11.5px] font-black uppercase tracking-wide text-ink-faint transition hover:bg-coral-soft hover:text-coral-deep">
                      Remove
                    </button>
                  </form>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
