"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { Activity, FamilyEvent, Member, RsvpAnswer } from "@/lib/types";
import { assignMember, respondToAssignment, rsvp, toggleTask } from "@/lib/actions";
import { PixarAvatar } from "./PixarAvatar";
import { btn, Pill } from "./ui";

export function RsvpControl({ event, me }: { event: FamilyEvent; me: Member }) {
  const mine = event.rsvps[me.id];
  const [headcount, setHeadcount] = useState(mine?.headcount ?? 1);
  const [justSaid, setJustSaid] = useState<RsvpAnswer | null>(null);
  const [pending, start] = useTransition();

  const options: Array<{ v: RsvpAnswer; label: string; emoji: string; on: string }> = [
    { v: "yes", label: "Going!", emoji: "🙌", on: "border-teal bg-teal text-white" },
    { v: "maybe", label: "Maybe", emoji: "🤔", on: "border-amber bg-amber text-white" },
    { v: "no", label: "Can't", emoji: "😢", on: "border-coral bg-coral text-white" },
  ];

  return (
    <div className="rounded-blob border-2 border-cream-deep bg-card p-4 shadow-puff">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-display text-base font-bold">Are you coming?</h3>
        <AnimatePresence>
          {justSaid === "yes" && (
            <motion.span
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              className="text-xl"
              aria-hidden
            >
              🎊
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="flex gap-2">
        {options.map((o) => {
          const active = mine?.answer === o.v;
          return (
            <button
              key={o.v}
              disabled={pending}
              onClick={() =>
                start(async () => {
                  await rsvp(event.id, o.v, o.v === "no" ? 0 : headcount);
                  setJustSaid(o.v);
                  setTimeout(() => setJustSaid(null), 1600);
                })
              }
              className={`flex-1 cursor-pointer rounded-2xl border-2 px-2 py-2.5 text-center text-[13.5px] font-extrabold shadow-puff transition-all hover:-translate-y-0.5 ${
                active ? o.on : "border-cream-deep bg-cream/60 text-ink-soft hover:border-teal/50"
              }`}
              aria-pressed={active}
            >
              <span className="block text-lg" aria-hidden>{o.emoji}</span>
              {o.label}
            </button>
          );
        })}
      </div>
      {mine?.answer !== "no" && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-cream-deep/60 px-4 py-2">
          <span className="text-[13px] font-extrabold text-ink-soft">How many of you?</span>
          <div className="flex items-center gap-2">
            <button
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl bg-card font-display text-base font-bold shadow-puff transition hover:text-coral-deep disabled:opacity-40"
              onClick={() => { const v = Math.max(1, headcount - 1); setHeadcount(v); if (mine) start(() => rsvp(event.id, mine.answer, v)); }}
              disabled={pending || headcount <= 1}
              aria-label="Fewer people"
            >
              −
            </button>
            <span className="w-6 text-center text-[15px] font-black tabular-nums">{headcount}</span>
            <button
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-xl bg-card font-display text-base font-bold shadow-puff transition hover:text-teal-deep disabled:opacity-40"
              onClick={() => { const v = Math.min(12, headcount + 1); setHeadcount(v); if (mine) start(() => rsvp(event.id, mine.answer, v)); }}
              disabled={pending || headcount >= 12}
              aria-label="More people"
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ActivityCard({ event, activity, me, membersById, assignable }: {
  event: FamilyEvent;
  activity: Activity;
  me: Member;
  membersById: Record<string, Member>;
  assignable: Member[];
}) {
  const [pending, start] = useTransition();
  const [declineOpen, setDeclineOpen] = useState(false);
  const [reason, setReason] = useState("");
  const mine = activity.assignees.find((a) => a.memberId === me.id);
  const accepted = activity.assignees.filter((a) => a.status !== "declined").length;
  const done = activity.tasks.filter((t) => t.done).length;
  const isAdmin = me.role === "admin";
  const canTick = isAdmin || Boolean(mine && mine.status !== "declined");
  const unassigned = assignable.filter((m) => !activity.assignees.some((a) => a.memberId === m.id));

  return (
    <div className="rounded-blob border-2 border-cream-deep bg-card p-4 shadow-puff">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[16.5px] font-bold leading-snug">{activity.title}</h3>
          <p className="mt-0.5 text-[13px] font-semibold text-ink-soft">{activity.description}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Pill tone="teal">🕐 {activity.timeSlot}</Pill>
            <Pill tone={accepted >= activity.needed ? "leaf" : "amber"}>
              {accepted}/{activity.needed} people
            </Pill>
            {activity.tasks.length > 0 && (
              <Pill tone={done === activity.tasks.length ? "leaf" : "neutral"}>
                ✓ {done}/{activity.tasks.length} tasks
              </Pill>
            )}
          </div>
        </div>
      </div>

      {/* assignees */}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {activity.assignees.map((a) => {
          const m = membersById[a.memberId];
          if (!m) return null;
          return (
            <span
              key={a.memberId}
              className={`flex items-center gap-1.5 rounded-full border-2 py-0.5 pl-0.5 pr-2.5 text-[12px] font-extrabold ${
                a.status === "accepted"
                  ? "border-leaf/40 bg-leaf-soft text-ink-soft"
                  : a.status === "declined"
                    ? "border-coral/30 bg-coral-soft/60 text-ink-faint line-through"
                    : "border-amber/50 bg-amber-soft text-ink-soft"
              }`}
              title={a.status === "declined" && a.reason ? `Declined: ${a.reason}` : a.status}
            >
              <PixarAvatar member={m} size={24} />
              {m.nickname ?? m.fullName.split(" ")[0]}
              {a.status === "invited" && " ⏳"}
            </span>
          );
        })}
        {isAdmin && unassigned.length > 0 && (
          <select
            className="cursor-pointer rounded-full border-2 border-dashed border-teal/50 bg-teal-soft/50 px-2.5 py-1 text-[12px] font-extrabold text-teal-deep outline-none"
            value=""
            disabled={pending}
            aria-label={`Assign someone to ${activity.title}`}
            onChange={(e) => { const v = e.target.value; if (v) start(() => assignMember(event.id, activity.id, v)); }}
          >
            <option value="">+ Assign someone</option>
            {unassigned.map((m) => (
              <option key={m.id} value={m.id}>{m.nickname ?? m.fullName}</option>
            ))}
          </select>
        )}
      </div>

      {/* my response */}
      {mine?.status === "invited" && (
        <div className="mt-3 rounded-2xl border-2 border-amber/60 bg-amber-soft p-3">
          <p className="text-[13.5px] font-extrabold text-amber-deep">You&apos;re invited to this activity!</p>
          {!declineOpen ? (
            <div className="mt-2 flex gap-2">
              <button className={btn.teal + " !px-4 !py-1.5 !text-[13px]"} disabled={pending} onClick={() => start(() => respondToAssignment(event.id, activity.id, true))}>
                Count me in
              </button>
              <button className={btn.soft + " !px-4 !py-1.5 !text-[13px]"} onClick={() => setDeclineOpen(true)}>
                Can&apos;t make it
              </button>
            </div>
          ) : (
            <div className="mt-2 flex gap-2">
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Quick reason (optional)"
                className="min-w-0 flex-1 rounded-xl border-2 border-cream-deep bg-card px-3 py-1.5 text-[13px] font-semibold outline-none focus:border-teal"
              />
              <button className={btn.primary + " !px-4 !py-1.5 !text-[13px]"} disabled={pending} onClick={() => start(() => respondToAssignment(event.id, activity.id, false, reason))}>
                Decline
              </button>
            </div>
          )}
        </div>
      )}

      {/* tasks */}
      {activity.tasks.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t-2 border-cream-deep pt-3">
          {activity.tasks.map((t) => (
            <li key={t.id}>
              <button
                disabled={!canTick || pending}
                onClick={() => start(() => toggleTask(event.id, activity.id, t.id))}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-[13.5px] font-bold transition ${
                  canTick ? "cursor-pointer hover:bg-cream-deep/70" : "cursor-default"
                } ${t.done ? "text-ink-faint" : "text-ink-soft"}`}
                aria-pressed={t.done}
              >
                <motion.span
                  animate={t.done ? { scale: [1, 1.3, 1] } : {}}
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 text-[11px] text-white ${
                    t.done ? "border-leaf bg-leaf" : "border-ink-faint/40 bg-card"
                  }`}
                  aria-hidden
                >
                  {t.done ? "✓" : ""}
                </motion.span>
                <span className={t.done ? "line-through" : ""}>{t.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
