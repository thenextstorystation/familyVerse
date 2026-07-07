import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { Composer, CommentSection, PollWidget, ReactionBar } from "@/components/feed-interactive";
import { PixarAvatar } from "@/components/PixarAvatar";
import { Card, MemberChip, Pill } from "@/components/ui";
import { daysUntilAnnual, firstName, fmtDateTime, timeAgo, TODAY } from "@/lib/format";
import type { Member } from "@/lib/types";

export default async function HomePage() {
  const me = await requireMember();
  const db = await readDb();
  const membersById = Object.fromEntries(db.members.map((m) => [m.id, m])) as Record<string, Member>;

  const living = db.members.filter((m) => m.status === "active" && !m.deathDate);
  const celebrations = living
    .flatMap((m) => {
      const items: Array<{ m: Member; kind: "birthday" | "anniversary"; days: number }> = [];
      const b = daysUntilAnnual(m.birthDate);
      if (b !== null) items.push({ m, kind: "birthday", days: b });
      const a = daysUntilAnnual(m.anniversary);
      if (a !== null && m.gender === "male") items.push({ m, kind: "anniversary", days: a }); // one entry per couple
      return items;
    })
    .sort((x, y) => x.days - y.days);

  const upcoming = db.events
    .filter((e) => new Date(e.start) >= TODAY)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 3);

  const openPolls = db.polls.filter((p) => new Date(p.deadline) >= TODAY);
  const myPages = db.pages.filter((p) => p.members.includes(me.id));
  const visiblePosts = db.posts.filter((p) => !p.pageId || db.pages.find((pg) => pg.id === p.pageId)?.members.includes(me.id));

  return (
    <div className="space-y-6">
      {/* Celebrations strip */}
      {celebrations.length > 0 && (
        <div className="rounded-blob border-2 border-amber/60 bg-gradient-to-r from-amber-soft via-coral-soft to-sky p-5 shadow-puff">
          <div className="mb-3 flex items-center gap-2">
            <span className="text-xl" aria-hidden>🎉</span>
            <h2 className="font-display text-lg font-bold">This week in the family</h2>
          </div>
          <div className="fv-scroll flex gap-4 overflow-x-auto pb-1.5">
            {celebrations.map(({ m, kind, days }) => {
              const spouse = kind === "anniversary" ? living.find((x) => x.anniversary === m.anniversary && x.id !== m.id) : null;
              return (
                <Link
                  key={m.id + kind}
                  href={`/members/${m.id}`}
                  className="flex min-w-36 flex-col items-center gap-1.5 rounded-2xl bg-card/80 px-4 py-3 text-center shadow-puff transition hover:-translate-y-1"
                >
                  <span className="flex">
                    <span className="animate-bob"><PixarAvatar member={m} size={56} celebrating /></span>
                    {spouse && (
                      <span className="-ml-4 animate-bob" style={{ animationDelay: "0.4s" }}>
                        <PixarAvatar member={spouse} size={56} celebrating />
                      </span>
                    )}
                  </span>
                  <span className="text-[13.5px] font-extrabold leading-tight">
                    {firstName(m)}{spouse ? ` & ${firstName(spouse)}` : ""}
                  </span>
                  <span className="text-[11px] font-black uppercase tracking-wide text-coral-deep">
                    {kind === "birthday" ? "🎂 Birthday" : "💍 Anniversary"} · {days === 0 ? "today!" : days === 1 ? "tomorrow" : `in ${days} days`}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_310px]">
        {/* Main column */}
        <div className="min-w-0 space-y-5">
          <Composer me={me} pages={myPages.map((p) => ({ id: p.id, name: p.name }))} />

          {openPolls.map((p) => (
            <PollWidget key={p.id} poll={p} me={me} membersById={membersById} />
          ))}

          {visiblePosts.map((post) => {
            const author = membersById[post.author];
            const page = post.pageId ? db.pages.find((p) => p.id === post.pageId) : null;
            return (
              <article key={post.id} className="rounded-blob border-2 border-cream-deep bg-card p-5 shadow-puff">
                <div className="flex items-center justify-between gap-3">
                  <MemberChip member={author} size={42} sub={timeAgo(post.createdAt)} />
                  {page && <Pill tone="teal">{page.name}</Pill>}
                </div>
                <p className="mt-3 whitespace-pre-wrap text-[15.5px] font-semibold leading-relaxed text-ink-soft">
                  {post.text}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <ReactionBar post={post} meId={me.id} />
                </div>
                <div className="mt-2">
                  <CommentSection post={post} me={me} membersById={membersById} />
                </div>
              </article>
            );
          })}
        </div>

        {/* Side column */}
        <aside className="space-y-5">
          <Card tone="sky">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Coming up</h2>
              <Link href="/events" className="text-[13px] font-extrabold text-teal-deep hover:underline">All events →</Link>
            </div>
            <div className="space-y-3">
              {upcoming.map((e) => {
                const yes = Object.values(e.rsvps).filter((r) => r.answer === "yes").length;
                return (
                  <Link
                    key={e.id}
                    href={`/events/${e.id}`}
                    className="block rounded-2xl border-2 border-transparent bg-card p-3.5 shadow-puff transition hover:-translate-y-0.5 hover:border-teal/50"
                  >
                    <div
                      className="mb-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wide"
                      style={{ background: `hsl(${e.hue} 85% 92%)`, color: `hsl(${e.hue} 60% 35%)` }}
                    >
                      {fmtDateTime(e.start)}
                    </div>
                    <div className="font-display text-[15.5px] font-bold leading-snug">{e.title}</div>
                    <div className="mt-1 text-[12.5px] font-bold text-ink-faint">
                      {yes} going{e.isGetTogether ? " · Get-together" : ""}
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-lg font-bold">Newest on the tree</h2>
            <div className="space-y-3">
              {[...db.members]
                .filter((m) => m.status === "active")
                .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
                .slice(0, 4)
                .map((m) => (
                  <MemberChip key={m.id} member={m} size={38} sub={m.jobTitle ?? m.hometown ?? ""} />
                ))}
            </div>
            <Link href="/tree" className="mt-4 inline-block text-[13px] font-extrabold text-teal-deep hover:underline">
              Open the family tree →
            </Link>
          </Card>

          <Card tone="amber">
            <div className="mb-1 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">My pages</h2>
              <Link href="/pages" className="text-[13px] font-extrabold text-amber-deep hover:underline">All pages →</Link>
            </div>
            <div className="space-y-1">
              {myPages.map((p) => (
                <Link key={p.id} href={`/pages/${p.id}`} className="flex items-center gap-2 rounded-xl px-1.5 py-1.5 transition hover:bg-card">
                  <span className="h-3 w-3 rounded-full" style={{ background: `hsl(${p.hue} 70% 55%)` }} aria-hidden />
                  <span className="text-[14px] font-extrabold text-ink-soft">{p.name}</span>
                  <span className="ml-auto text-[12px] font-bold text-ink-faint">{p.members.length}</span>
                </Link>
              ))}
              {myPages.length === 0 && <p className="text-sm font-semibold text-ink-faint">No pages yet — an admin can add you.</p>}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
