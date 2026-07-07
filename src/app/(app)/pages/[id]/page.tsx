import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { CommentSection, Composer, ReactionBar } from "@/components/feed-interactive";
import { PixarAvatar } from "@/components/PixarAvatar";
import { Card, EmptyState, MemberChip, Pill } from "@/components/ui";
import { timeAgo } from "@/lib/format";
import type { Member } from "@/lib/types";

export default async function PageDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireMember();
  const db = await readDb();
  const page = db.pages.find((p) => p.id === id);
  if (!page) notFound();

  const membersById = Object.fromEntries(db.members.map((m) => [m.id, m])) as Record<string, Member>;
  const posts = db.posts.filter((p) => p.pageId === page.id);
  const amMember = page.members.includes(me.id);

  return (
    <div>
      <div
        className="mb-6 rounded-blob border-2 border-cream-deep p-6 shadow-puff sm:p-8"
        style={{ background: `linear-gradient(120deg, hsl(${page.hue} 85% 86%), hsl(${(page.hue + 50) % 360} 80% 90%))` }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="neutral">Family page</Pill>
          {amMember ? <Pill tone="teal">You&apos;re a member</Pill> : <Pill tone="amber">View only — ask an admin to join</Pill>}
        </div>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">{page.name}</h1>
        <p className="mt-1 max-w-2xl text-[15px] font-semibold text-ink-soft">{page.description}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-5">
          {amMember && me.role !== "viewer" && (
            <PagePinnedComposer me={me} page={page} />
          )}
          {posts.length === 0 && <EmptyState title="No posts here yet" hint={amMember ? "Break the silence — you know you want to." : "Members of this page haven't posted yet."} />}
          {posts.map((post) => (
            <article key={post.id} className="rounded-blob border-2 border-cream-deep bg-card p-5 shadow-puff">
              <div className="flex items-center justify-between gap-3">
                <MemberChip member={membersById[post.author]} size={42} sub={timeAgo(post.createdAt)} />
              </div>
              <p className="mt-3 whitespace-pre-wrap text-[15.5px] font-semibold leading-relaxed text-ink-soft">{post.text}</p>
              <div className="mt-4"><ReactionBar post={post} meId={me.id} /></div>
              <div className="mt-2"><CommentSection post={post} me={me} membersById={membersById} /></div>
            </article>
          ))}
        </div>

        <aside>
          <Card>
            <h2 className="mb-3 font-display text-lg font-bold">Members · {page.members.length}</h2>
            <div className="grid grid-cols-4 gap-2">
              {page.members.map((mid) => {
                const m = membersById[mid];
                return m ? (
                  <Link key={mid} href={`/members/${mid}`} className="flex flex-col items-center gap-1 transition hover:-translate-y-0.5" title={m.fullName}>
                    <PixarAvatar member={m} size={44} />
                    <span className="w-full truncate text-center text-[10.5px] font-extrabold text-ink-soft">
                      {m.nickname ?? m.fullName.split(" ")[0]}
                    </span>
                  </Link>
                ) : null;
              })}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function PagePinnedComposer({ me, page }: { me: Member; page: { id: string; name: string } }) {
  return <Composer me={me} pages={[{ id: page.id, name: page.name }]} defaultPageId={page.id} />;
}
