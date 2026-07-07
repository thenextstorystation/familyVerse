import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { PollWidget } from "@/components/feed-interactive";
import { PageHeader } from "@/components/ui";
import { TODAY } from "@/lib/format";
import type { Member } from "@/lib/types";

export default async function PollsPage() {
  const me = await requireMember();
  const db = await readDb();
  const membersById = Object.fromEntries(db.members.map((m) => [m.id, m])) as Record<string, Member>;
  const open = db.polls.filter((p) => new Date(p.deadline) >= TODAY);
  const closed = db.polls.filter((p) => new Date(p.deadline) < TODAY);

  return (
    <div>
      <PageHeader kicker="Family decisions, made together" title="Polls" />
      <div className="grid gap-5 lg:grid-cols-2">
        {open.map((p) => (
          <PollWidget key={p.id} poll={p} me={me} membersById={membersById} />
        ))}
      </div>
      {closed.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-display text-xl font-bold text-ink-faint">Closed polls</h2>
          <div className="grid gap-5 opacity-80 lg:grid-cols-2">
            {closed.map((p) => (
              <PollWidget key={p.id} poll={p} me={me} membersById={membersById} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
