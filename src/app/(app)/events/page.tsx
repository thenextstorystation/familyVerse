import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { PixarAvatar } from "@/components/PixarAvatar";
import { PageHeader, Pill } from "@/components/ui";
import { fmtDateTime, TODAY } from "@/lib/format";

export default async function EventsPage() {
  const me = await requireMember();
  const db = await readDb();
  const membersById = new Map(db.members.map((m) => [m.id, m]));
  const events = [...db.events].sort((a, b) => a.start.localeCompare(b.start));
  const upcoming = events.filter((e) => new Date(e.start) >= TODAY);
  const past = events.filter((e) => new Date(e.start) < TODAY);

  const EventCard = ({ e, index }: { e: (typeof events)[number]; index: number }) => {
    const yes = Object.entries(e.rsvps).filter(([, r]) => r.answer === "yes");
    const heads = yes.reduce((s, [, r]) => s + r.headcount, 0);
    return (
      <Link
        href={`/events/${e.id}`}
        className="animate-pop group block overflow-hidden rounded-blob border-2 border-cream-deep bg-card shadow-puff transition-all hover:-translate-y-1 hover:shadow-puff-lg"
        style={{ animationDelay: `${index * 70}ms` }}
      >
        <div
          className="flex items-end justify-between px-5 pb-3 pt-6"
          style={{ background: `linear-gradient(135deg, hsl(${e.hue} 90% 88%), hsl(${(e.hue + 40) % 360} 85% 90%))` }}
        >
          <div>
            <div className="text-[12px] font-black uppercase tracking-widest" style={{ color: `hsl(${e.hue} 55% 35%)` }}>
              {fmtDateTime(e.start)}
            </div>
            <h2 className="font-display text-2xl font-extrabold leading-tight">{e.title}</h2>
          </div>
          {e.isGetTogether && <Pill tone="coral">Get-together</Pill>}
        </div>
        <div className="px-5 py-4">
          <p className="line-clamp-2 text-[14px] font-semibold leading-relaxed text-ink-soft">{e.description}</p>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center">
              {yes.slice(0, 7).map(([id], i) => {
                const m = membersById.get(id);
                return m ? (
                  <span key={id} className="-ml-2 first:ml-0 transition-transform group-hover:translate-x-0.5" style={{ zIndex: 9 - i }}>
                    <PixarAvatar member={m} size={34} title={m.fullName} />
                  </span>
                ) : null;
              })}
              <span className="ml-2.5 text-[13px] font-extrabold text-ink-faint">{heads} coming</span>
            </div>
            <span className="text-[13px] font-black text-teal-deep transition group-hover:translate-x-1">→</span>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div>
      <PageHeader
        kicker="Gatherings big & small"
        title="Events"
        action={
          me.role === "admin" ? (
            <Link
              href="/events/new"
              className="rounded-2xl bg-coral px-4 py-2 font-display text-[14.5px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep"
            >
              + New event
            </Link>
          ) : undefined
        }
      />
      <div className="grid gap-5 md:grid-cols-2">
        {upcoming.map((e, i) => <EventCard key={e.id} e={e} index={i} />)}
      </div>
      {past.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-display text-xl font-bold text-ink-faint">Past events</h2>
          <div className="grid gap-5 opacity-70 md:grid-cols-2">
            {past.map((e, i) => <EventCard key={e.id} e={e} index={i} />)}
          </div>
        </>
      )}
    </div>
  );
}
