import { redirect } from "next/navigation";
import { SignOutButton } from "@clerk/nextjs";
import { authMode } from "@/lib/auth-config";
import { getSessionMember, getVerifiedClerkEmails } from "@/lib/session";
import { readDb } from "@/lib/store";

/**
 * Clerk mode only: shown to a signed-in Clerk user whose email matches no
 * member. If they already have a pending profile (via an invite), show the
 * awaiting-approval state instead.
 */
export default async function InviteRequiredPage() {
  if (authMode() !== "clerk") redirect("/sign-in");
  const { auth } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  const me = await getSessionMember();
  if (me) redirect("/");

  const db = await readDb();
  const emails = await getVerifiedClerkEmails();
  const pending = db.members.find(
    (m) =>
      m.status === "pending" &&
      (m.clerkUserId === userId || (m.email && emails.includes(m.email.toLowerCase()))),
  );

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10">
      <div className="animate-pop rounded-blob border-2 border-cream-deep bg-card p-6 shadow-puff-lg sm:p-8">
        <div className="mb-1 text-xs font-black uppercase tracking-widest text-teal-deep">
          The Kaimal Family · FamilyVerse
        </div>
        {pending ? (
          <>
            <h1 className="font-display text-3xl font-extrabold">You&apos;re almost in! 🌱</h1>
            <p className="mt-3 text-[15px] font-semibold leading-relaxed text-ink-soft">
              Your request is with the family admins. Once someone approves you, your character
              takes its place on the tree and you&apos;ll get the full tour.
            </p>
          </>
        ) : (
          <>
            <h1 className="font-display text-3xl font-extrabold">You need an invite 💌</h1>
            <p className="mt-3 text-[15px] font-semibold leading-relaxed text-ink-soft">
              FamilyVerse is a private, invite-only family space, and your account isn&apos;t linked
              to anyone on the tree yet. Ask the family admin for an invite link — it looks like
              <span className="font-extrabold"> familyverse.example/join/CODE</span> — and open it
              while signed in.
            </p>
          </>
        )}
        <div className="mt-6">
          <SignOutButton redirectUrl="/sign-in">
            <button className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-coral px-6 py-3 font-display text-base font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep">
              Sign out
            </button>
          </SignOutButton>
        </div>
      </div>
    </main>
  );
}
