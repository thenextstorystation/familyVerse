"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { SignOutButton } from "@clerk/nextjs";
import type { AppNotification, Member } from "@/lib/types";
import { PixarAvatar } from "./PixarAvatar";
import { markNotificationsRead, signOut } from "@/lib/actions";

/** Demo mode: server-action sign-out. Clerk mode: Clerk's client sign-out. */
function SignOutControl({ clerkMode, children }: { clerkMode: boolean; children: React.ReactNode }) {
  if (clerkMode) return <SignOutButton redirectUrl="/sign-in">{children}</SignOutButton>;
  return <form action={signOut}>{children}</form>;
}

const LINKS: Array<{ href: string; label: string; icon: string; adminOnly?: boolean; mobile?: boolean }> = [
  { href: "/", label: "Home", mobile: true, icon: "M3 11.2 12 4l9 7.2v7.3a1.5 1.5 0 0 1-1.5 1.5H15v-6h-6v6H4.5A1.5 1.5 0 0 1 3 18.5Z" },
  { href: "/tree", label: "Tree", mobile: true, icon: "M12 3a3.5 3.5 0 0 1 3.5 3.5c0 .8-.3 1.6-.8 2.2a4 4 0 0 1 2.8 3.8v.5h-4v3.5l2.5 3.5h-8L10.5 16.5V13h-4v-.5a4 4 0 0 1 2.8-3.8 3.5 3.5 0 0 1-.8-2.2A3.5 3.5 0 0 1 12 3Z" },
  { href: "/members", label: "Family", mobile: true, icon: "M8.5 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm7 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm-7 2c-2.7 0-5.5 1.3-5.5 3.5V19h11v-2.5c0-2.2-2.8-3.5-5.5-3.5Zm7 0c-.4 0-.8 0-1.2.1a4.5 4.5 0 0 1 1.7 3.4V19h5v-2.5c0-2.2-2.8-3.5-5.5-3.5Z" },
  { href: "/events", label: "Events", mobile: true, icon: "M7 3v2H5.5A1.5 1.5 0 0 0 4 6.5v12A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-12A1.5 1.5 0 0 0 18.5 5H17V3h-2v2H9V3Zm-1 7h12v8H6Zm3 2v2h2v-2Zm4 0v2h2v-2Z" },
  { href: "/polls", label: "Polls", icon: "M5 20V10h3v10Zm5.5 0V4h3v16ZM16 20v-7h3v7Z" },
  { href: "/memories", label: "Memories", mobile: true, icon: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm.5 12.5h13l-4.2-6-3.2 4-2.1-2.5ZM8 10a1.7 1.7 0 1 0-1.7-1.7A1.7 1.7 0 0 0 8 10Z" },
  { href: "/funds", label: "Funds", mobile: true, icon: "M6 4h12l-1.5 3H14a4 4 0 0 1 3.5 2H19l-1 2h-.3a4.7 4.7 0 0 1-4.7 4h-1.5l6 5h-3l-6-5v-2h4a2.6 2.6 0 0 0 2.4-2H7l1-2h6.7A2.6 2.6 0 0 0 12.5 7H7Z" },
  { href: "/admin", label: "Admin", icon: "M12 2 4 5.5V11c0 5 3.4 9.3 8 10.5 4.6-1.2 8-5.5 8-10.5V5.5Zm0 4.5a2.5 2.5 0 1 1-2.5 2.5A2.5 2.5 0 0 1 12 6.5ZM12 18a6.8 6.8 0 0 1-4.5-2c.1-1.5 3-2.3 4.5-2.3s4.4.8 4.5 2.3A6.8 6.8 0 0 1 12 18Z", adminOnly: true },
];

export function Nav({ me, notifications, clerkMode = false }: { me: Member; notifications: AppNotification[]; clerkMode?: boolean }) {
  const pathname = usePathname();
  const [bellOpen, setBellOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  const items = LINKS.filter((l) => !l.adminOnly || me.role === "admin");

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col gap-1 border-r-2 border-cream-deep bg-card/80 p-4 backdrop-blur-md lg:flex">
        <Link href="/" className="mb-4 flex items-center gap-2.5 px-2 pt-1">
          <Logo />
          <div className="leading-tight">
            <div className="font-display text-xl font-bold tracking-tight">FamilyVerse</div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-ink-faint">The Kaimal Family</div>
          </div>
        </Link>

        {items.map((l) => {
          const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[15px] font-extrabold transition-colors ${
                active ? "text-white" : "text-ink-soft hover:bg-amber-soft hover:text-ink"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-2xl bg-teal shadow-puff"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <svg viewBox="0 0 24 24" className="relative h-5 w-5 shrink-0" fill="currentColor" aria-hidden>
                <path d={l.icon} />
              </svg>
              <span className="relative">{l.label}</span>
            </Link>
          );
        })}

        <div className="mt-auto space-y-3">
          <NotificationsBell
            notifications={notifications}
            unread={unread}
            open={bellOpen}
            setOpen={setBellOpen}
          />
          <div className="flex items-center gap-2.5 rounded-2xl bg-cream-deep/70 p-2.5">
            <PixarAvatar member={me} size={42} />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-sm font-extrabold">{me.nickname ?? me.fullName.split(" ")[0]}</div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-faint">{me.role}</div>
            </div>
            <SignOutControl clerkMode={clerkMode}>
              <button
                className="cursor-pointer rounded-xl p-2 text-ink-faint transition hover:bg-coral-soft hover:text-coral-deep"
                title="Sign out"
                aria-label="Sign out"
              >
                <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="currentColor" aria-hidden>
                  <path d="M10 4h-5v16h5v-2h-3v-12h3zm4.5 3-1.4 1.4 2.6 2.6h-8.7v2h8.7l-2.6 2.6 1.4 1.4 5-5z" />
                </svg>
              </button>
            </SignOutControl>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b-2 border-cream-deep bg-card/85 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <Logo small />
          <span className="font-display text-lg font-bold">FamilyVerse</span>
        </Link>
        <div className="flex items-center gap-2">
          <NotificationsBell notifications={notifications} unread={unread} open={bellOpen} setOpen={setBellOpen} compact />
          <SignOutControl clerkMode={clerkMode}>
            <button className="cursor-pointer rounded-xl p-1" aria-label="Sign out">
              <PixarAvatar member={me} size={36} />
            </button>
          </SignOutControl>
        </div>
      </header>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t-2 border-cream-deep bg-card/90 px-2 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5 backdrop-blur-md lg:hidden">
        {items.filter((l) => l.mobile).map((l) => {
          const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex min-w-11 flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[10px] font-extrabold ${
                active ? "text-teal-deep" : "text-ink-faint"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5.5 w-5.5" fill="currentColor" aria-hidden>
                <path d={l.icon} />
              </svg>
              {l.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

function NotificationsBell({ notifications, unread, open, setOpen, compact }: {
  notifications: AppNotification[];
  unread: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  compact?: boolean;
}) {
  return (
    <div className="relative">
      <button
        onClick={() => {
          setOpen(!open);
          if (!open && unread > 0) void markNotificationsRead();
        }}
        className={`relative flex cursor-pointer items-center gap-2.5 rounded-2xl font-extrabold transition hover:bg-amber-soft ${
          compact ? "p-2" : "w-full px-3.5 py-2.5 text-[15px] text-ink-soft"
        }`}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
          <path d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2Zm7-5.5v-1l-1.5-1.8V9.5a5.5 5.5 0 0 0-4-5.3V3.5a1.5 1.5 0 0 0-3 0v.7a5.5 5.5 0 0 0-4 5.3v4.2L5 15.5v1Z" />
        </svg>
        {!compact && <span>Notifications</span>}
        {unread > 0 && (
          <span className={`absolute flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 text-[11px] font-black text-white ${compact ? "-right-0.5 -top-0.5" : "right-3 top-1/2 -translate-y-1/2"}`}>
            {unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
            className={`absolute z-50 max-h-80 w-72 overflow-auto rounded-2xl border-2 border-cream-deep bg-card p-2 shadow-puff-lg ${
              compact ? "right-0 top-11" : "bottom-14 left-0"
            }`}
          >
            <div className="px-2 pb-1 pt-1.5 text-xs font-black uppercase tracking-widest text-ink-faint">Notifications</div>
            {notifications.length === 0 && (
              <div className="px-2 py-4 text-sm font-semibold text-ink-faint">All caught up — nothing new. 🌤️</div>
            )}
            {notifications.map((n) => (
              <Link
                key={n.id}
                href={n.href ?? "/"}
                onClick={() => setOpen(false)}
                className="block rounded-xl px-2.5 py-2 text-[13.5px] font-semibold leading-snug text-ink-soft transition hover:bg-teal-soft"
              >
                {n.text}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Logo({ small }: { small?: boolean }) {
  const s = small ? 34 : 40;
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden className="animate-bob">
      <circle cx="24" cy="24" r="22" fill="#ffb13d" />
      <circle cx="24" cy="24" r="22" fill="none" stroke="#e79415" strokeWidth="2.5" />
      <circle cx="17" cy="19" r="5.5" fill="#fff8ec" />
      <circle cx="31" cy="19" r="5.5" fill="#fff8ec" />
      <circle cx="24" cy="30" r="5.5" fill="#fff8ec" />
      <circle cx="17" cy="19" r="2.6" fill="#ff6b57" />
      <circle cx="31" cy="19" r="2.6" fill="#14998c" />
      <circle cx="24" cy="30" r="2.6" fill="#7c9e3f" />
      <path d="M19 21.5 22.5 27M29 21.5 25.5 27" stroke="#e79415" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
