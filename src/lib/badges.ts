import type { Db, Member } from "./types";

/** Playful participation badges (spec "Later": gamification). Computed, never stored. */

export interface Badge {
  emoji: string;
  label: string;
  detail: string;
}

export function badgesFor(m: Member, db: Db): Badge[] {
  const out: Badge[] = [];

  const yesRsvps = db.events.filter((e) => e.rsvps[m.id]?.answer === "yes").length;
  if (yesRsvps >= 2) out.push({ emoji: "🎉", label: "Never misses", detail: `Said yes to ${yesRsvps} events` });

  const accepted = db.events.flatMap((e) => e.activities).filter((a) => a.assignees.some((x) => x.memberId === m.id && x.status === "accepted")).length;
  if (accepted >= 1) out.push({ emoji: "🤝", label: "Committee star", detail: `Signed up for ${accepted} ${accepted === 1 ? "duty" : "duties"}` });

  const contributed = db.txns.filter((t) => t.kind === "contribution" && t.memberId === m.id).reduce((s, t) => s + t.amount, 0);
  if (contributed >= 3000) out.push({ emoji: "💛", label: "Fund pillar", detail: `₹${contributed.toLocaleString("en-IN")} contributed` });

  const votes = db.polls.filter((p) => p.votes[m.id]?.length).length;
  if (votes >= 2) out.push({ emoji: "🗳️", label: "Every voice", detail: `Voted in ${votes} polls` });

  const uploads = db.photos.filter((p) => p.uploadedBy === m.id).length;
  if (uploads >= 1) out.push({ emoji: "📸", label: "Memory keeper", detail: `${uploads} ${uploads === 1 ? "photo" : "photos"} shared` });

  const posts = db.posts.filter((p) => p.author === m.id).length;
  if (posts >= 2) out.push({ emoji: "📣", label: "Town crier", detail: `${posts} posts on the feed` });

  if (m.joinedAt <= "2026-05-02") out.push({ emoji: "🌱", label: "Founding member", detail: "Here since the very first day" });

  return out;
}
