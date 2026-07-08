import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { PixarAvatar } from "@/components/PixarAvatar";
import { CharacterStudio } from "@/components/CharacterStudio";
import { Card, MemberChip, PageHeader, Pill } from "@/components/ui";
import { childrenOf, generations, parentsOf, siblingsOf, spouseOf } from "@/lib/family";
import { badgesFor } from "@/lib/badges";
import { ageOf, canSee, fmtDate, GEN_COLORS, timeAgo } from "@/lib/format";

export default async function MemberProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireMember();
  const db = await readDb();
  const m = db.members.find((x) => x.id === id && x.status === "active");
  if (!m) notFound();

  const gens = generations(db.members, db.relationships);
  const gen = gens.get(m.id) ?? 0;
  const rels = db.relationships;
  const byId = new Map(db.members.map((x) => [x.id, x]));
  const get = (ids: string[]) => ids.map((i) => byId.get(i)).filter((x) => x && x.status === "active") as NonNullable<ReturnType<typeof byId.get>>[];

  const spouse = spouseOf(m.id, rels);
  const parents = get(parentsOf(m.id, rels));
  const kids = get(childrenOf(m.id, rels));
  const sibs = get(siblingsOf(m.id, rels));

  const canEdit = me.id === m.id || me.role === "admin";
  const badges = badgesFor(m, db);
  const taggedPhotos = db.photos.filter((p) => p.tagged.includes(m.id)).slice(0, 6);
  const posts = db.posts.filter((p) => p.author === m.id).slice(0, 3);
  const myAssignments = db.events.flatMap((e) =>
    e.activities
      .filter((a) => a.assignees.some((x) => x.memberId === m.id))
      .map((a) => ({ event: e, activity: a, status: a.assignees.find((x) => x.memberId === m.id)!.status })),
  );

  const details: Array<{ label: string; value?: string; visible: boolean }> = [
    { label: "Born", value: `${fmtDate(m.birthDate)}${m.deathDate ? "" : ` · ${ageOf(m)} years`}`, visible: true },
    ...(m.deathDate ? [{ label: "Remembered since", value: fmtDate(m.deathDate), visible: true }] : []),
    ...(m.anniversary ? [{ label: "Anniversary", value: fmtDate(m.anniversary), visible: true }] : []),
    { label: "Hometown", value: m.hometown, visible: true },
    { label: "Lives at", value: m.address, visible: !!m.address && canSee(m.privacy.address, me, m) },
    { label: "Work", value: m.jobTitle ? `${m.jobTitle}${m.company ? ` · ${m.company}` : ""}` : undefined, visible: !!m.jobTitle && canSee(m.privacy.job, me, m) },
    { label: "Phone", value: m.phone, visible: !!m.phone && canSee(m.privacy.phone, me, m) },
    { label: "Email", value: m.email, visible: !!m.email },
    { label: "Blood group", value: m.bloodGroup, visible: !!m.bloodGroup },
  ];

  return (
    <div>
      <PageHeader
        kicker={m.deathDate ? "Remembered with love" : undefined}
        title={m.fullName}
        action={
          <div className="flex items-center gap-2">
            {m.role === "admin" && <Pill tone="coral">Admin</Pill>}
            {m.nickname && <Pill tone="amber">“{m.nickname}”</Pill>}
            {m.id !== me.id && (
              <Link
                href={`/relation?b=${m.id}`}
                className="rounded-2xl border-2 border-cream-deep bg-card px-4 py-2 text-[13.5px] font-extrabold text-teal-deep shadow-puff transition hover:-translate-y-0.5 hover:border-teal"
              >
                🧭 Related how?
              </Link>
            )}
            {canEdit && (
              <Link
                href={`/members/${m.id}/edit`}
                className="rounded-2xl border-2 border-cream-deep bg-card px-4 py-2 text-[13.5px] font-extrabold text-teal-deep shadow-puff transition hover:-translate-y-0.5 hover:border-teal"
              >
                ✏️ Edit profile
              </Link>
            )}
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Left: character + details */}
        <div className="space-y-5">
          <Card className="flex flex-col items-center text-center">
            <CharacterStudio member={m} canEdit={canEdit} ring={GEN_COLORS[gen % GEN_COLORS.length]} />
            {m.bio && <p className="mt-4 text-[14px] font-semibold leading-relaxed text-ink-soft">{m.bio}</p>}
            {badges.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-1.5 border-t-2 border-cream-deep pt-4">
                {badges.map((b) => (
                  <span
                    key={b.label}
                    title={b.detail}
                    className="inline-flex cursor-help items-center gap-1 rounded-full border-2 border-amber/50 bg-amber-soft px-2.5 py-0.5 text-[11.5px] font-black uppercase tracking-wide text-amber-deep"
                  >
                    <span aria-hidden>{b.emoji}</span> {b.label}
                  </span>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-lg font-bold">Details</h2>
            <dl className="space-y-2.5">
              {details.filter((d) => d.visible && d.value).map((d) => (
                <div key={d.label} className="flex items-baseline justify-between gap-3">
                  <dt className="shrink-0 text-[11.5px] font-black uppercase tracking-widest text-ink-faint">{d.label}</dt>
                  <dd className="text-right text-[14px] font-extrabold text-ink-soft">{d.value}</dd>
                </div>
              ))}
            </dl>
            {me.id !== m.id && me.role !== "admin" && (
              <p className="mt-3 border-t-2 border-cream-deep pt-2.5 text-[11.5px] font-bold leading-snug text-ink-faint">
                🔒 Some fields may be hidden by {m.nickname ?? m.fullName.split(" ")[0]}&apos;s privacy settings.
              </p>
            )}
          </Card>
        </div>

        {/* Right: family + activity */}
        <div className="min-w-0 space-y-5">
          <Card tone="sky">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Closest branches</h2>
              <Link href="/tree" className="text-[13px] font-extrabold text-teal-deep hover:underline">See on tree →</Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { label: "Partner", people: spouse ? get([spouse]) : [] },
                { label: "Parents", people: parents },
                { label: "Siblings", people: sibs },
                { label: "Children", people: kids },
              ]
                .filter((g) => g.people.length)
                .map((g) => (
                  <div key={g.label} className="rounded-2xl bg-card p-3.5 shadow-puff">
                    <div className="mb-2 text-[11px] font-black uppercase tracking-widest text-ink-faint">{g.label}</div>
                    <div className="flex flex-wrap gap-3">
                      {g.people.map((p) => (
                        <Link key={p!.id} href={`/members/${p!.id}`} className="flex flex-col items-center gap-1 transition hover:-translate-y-0.5">
                          <PixarAvatar member={p!} size={52} ring={GEN_COLORS[(gens.get(p!.id) ?? 0) % GEN_COLORS.length]} />
                          <span className="text-[12px] font-extrabold">{p!.nickname ?? p!.fullName.split(" ")[0]}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </Card>

          {myAssignments.length > 0 && (
            <Card tone="amber">
              <h2 className="mb-3 font-display text-lg font-bold">Get-together duties</h2>
              <div className="space-y-2">
                {myAssignments.map(({ event, activity, status }) => (
                  <Link
                    key={activity.id}
                    href={`/events/${event.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-card px-4 py-2.5 shadow-puff transition hover:-translate-y-0.5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[14.5px] font-extrabold">{activity.title}</span>
                      <span className="block text-[12px] font-bold text-ink-faint">{event.title}</span>
                    </span>
                    <Pill tone={status === "accepted" ? "leaf" : status === "declined" ? "coral" : "amber"}>{status}</Pill>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {taggedPhotos.length > 0 && (
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Tagged memories</h2>
                <Link href="/memories" className="text-[13px] font-extrabold text-teal-deep hover:underline">Albums →</Link>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {taggedPhotos.map((p) => (
                  <Link key={p.id} href={`/memories/${p.albumId}`} className="block overflow-hidden rounded-xl border-2 border-cream-deep transition hover:-translate-y-0.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/photos/${p.id}`} alt={p.caption ?? "Family photo"} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                  </Link>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-display text-lg font-bold">Recent activity</h2>
            {posts.length === 0 && <p className="text-sm font-semibold text-ink-faint">No posts yet — quiet one, this.</p>}
            <div className="space-y-3">
              {posts.map((p) => (
                <div key={p.id} className="rounded-2xl bg-cream-deep/60 p-4">
                  <div className="mb-1 flex items-center justify-between">
                    <MemberChip member={m} size={28} href={false} />
                    <span className="text-[11.5px] font-bold text-ink-faint">{timeAgo(p.createdAt)}</span>
                  </div>
                  <p className="line-clamp-3 text-[14px] font-semibold leading-relaxed text-ink-soft">{p.text}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
