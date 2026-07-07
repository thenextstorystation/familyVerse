import Link from "next/link";
import type { Member } from "@/lib/types";
import { PixarAvatar } from "./PixarAvatar";

export function PageHeader({ title, kicker, action }: { title: string; kicker?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {kicker && <div className="mb-1 text-xs font-black uppercase tracking-widest text-teal-deep">{kicker}</div>}
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "", tone = "card" }: { children: React.ReactNode; className?: string; tone?: "card" | "sky" | "amber" | "coral" | "teal" }) {
  const tones: Record<string, string> = {
    card: "bg-card border-cream-deep",
    sky: "bg-sky/60 border-sky-deep/60",
    amber: "bg-amber-soft border-amber/50",
    coral: "bg-coral-soft border-coral/40",
    teal: "bg-teal-soft border-teal/30",
  };
  return (
    <div className={`rounded-blob border-2 p-5 shadow-puff ${tones[tone]} ${className}`}>
      {children}
    </div>
  );
}

export function MemberChip({ member, size = 30, ring, sub, href = true }: { member: Member; size?: number; ring?: string; sub?: string; href?: boolean }) {
  const inner = (
    <span className="inline-flex max-w-full items-center gap-2">
      <PixarAvatar member={member} size={size} ring={ring} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-extrabold">{member.nickname ?? member.fullName.split(" ")[0]}</span>
        {sub && <span className="block truncate text-[11px] font-bold text-ink-faint">{sub}</span>}
      </span>
    </span>
  );
  if (!href) return inner;
  return (
    <Link href={`/members/${member.id}`} className="transition-opacity hover:opacity-75">
      {inner}
    </Link>
  );
}

export function Pill({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "teal" | "coral" | "amber" | "leaf" }) {
  const tones: Record<string, string> = {
    neutral: "bg-cream-deep text-ink-soft",
    teal: "bg-teal-soft text-teal-deep",
    coral: "bg-coral-soft text-coral-deep",
    amber: "bg-amber-soft text-amber-deep",
    leaf: "bg-leaf-soft text-leaf",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-black uppercase tracking-wide ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-blob border-2 border-dashed border-sky-deep bg-sky/40 p-8 text-center">
      <div className="font-display text-lg font-bold text-ink-soft">{title}</div>
      {hint && <div className="mt-1 text-sm font-semibold text-ink-faint">{hint}</div>}
    </div>
  );
}

export const btn = {
  primary:
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-coral px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition-all hover:-translate-y-0.5 hover:bg-coral-deep active:translate-y-0 active:shadow-press disabled:cursor-not-allowed disabled:opacity-50",
  teal:
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-teal px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition-all hover:-translate-y-0.5 hover:bg-teal-deep active:translate-y-0 active:shadow-press disabled:cursor-not-allowed disabled:opacity-50",
  soft:
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-cream-deep bg-card px-4 py-2 text-sm font-extrabold text-ink-soft shadow-puff transition-all hover:-translate-y-0.5 hover:border-teal hover:text-teal-deep active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50",
  ghost:
    "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-extrabold text-ink-faint transition hover:bg-cream-deep hover:text-ink",
};
