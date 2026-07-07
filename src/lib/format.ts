import type { Member, Visibility } from "./types";

export const inr = (n: number) =>
  `₹${n.toLocaleString("en-IN")}`;

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
  });
}

export function timeAgo(iso: string, now = new Date("2026-07-07T12:00:00Z")): string {
  const s = Math.max(1, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000));
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(iso);
}

/** Demo clock — the seeded world lives around 7 July 2026. */
export const TODAY = new Date("2026-07-07T12:00:00Z");

export function ageOf(m: Member): number {
  const end = m.deathDate ? new Date(m.deathDate) : TODAY;
  const b = new Date(m.birthDate);
  let a = end.getFullYear() - b.getFullYear();
  if (end.getMonth() < b.getMonth() || (end.getMonth() === b.getMonth() && end.getDate() < b.getDate())) a--;
  return a;
}

export function firstName(m: Member): string {
  return m.nickname ?? m.fullName.split(" ")[0];
}

/** days until next occurrence of a MM-DD within the next `window` days; null otherwise */
export function daysUntilAnnual(iso: string | undefined, window = 7): number | null {
  if (!iso) return null;
  const d = new Date(iso);
  const next = new Date(Date.UTC(TODAY.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  let diff = Math.floor((next.getTime() - Date.UTC(TODAY.getUTCFullYear(), TODAY.getUTCMonth(), TODAY.getUTCDate())) / 86400000);
  if (diff < 0) {
    const ny = new Date(Date.UTC(TODAY.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate()));
    diff = Math.floor((ny.getTime() - Date.UTC(TODAY.getUTCFullYear(), TODAY.getUTCMonth(), TODAY.getUTCDate())) / 86400000);
  }
  return diff <= window ? diff : null;
}

export function canSee(field: Visibility, viewer: Member, owner: Member): boolean {
  if (viewer.id === owner.id || viewer.role === "admin") return true;
  if (field === "family") return true;
  if (field === "admins") return false;
  return false;
}

/** Warm ring color per generation (index 0 = eldest). */
export const GEN_COLORS = ["#c47b3a", "#e0995a", "#2aa198", "#ff7a5c", "#7c9e3f"];
export const GEN_NAMES = ["Ancestors", "Grandparents", "Parents", "Kids"];
