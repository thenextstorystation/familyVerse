import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { authMode } from "@/lib/auth-config";
import { readDb } from "@/lib/store";
import { joinWithInvite } from "@/lib/actions";
import { Field, inputCls, Notice, selectCls } from "@/components/forms";

export default async function JoinPage({ params, searchParams }: {
  params: Promise<{ code: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { code } = await params;
  const sp = await searchParams;
  const db = await readDb();
  const invite = db.invites.find((i) => i.code === code.toUpperCase());
  const valid = invite && !invite.usedBy;
  const done = Boolean(sp.done);

  // Clerk mode: an invite is completed while signed in, so the pending
  // profile can be linked to the Clerk account for the approval flow.
  let clerkEmail: string | undefined;
  if (authMode() === "clerk" && valid && !done) {
    const { auth, currentUser } = await import("@clerk/nextjs/server");
    const { userId } = await auth();
    if (!userId) {
      return (
        <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center justify-center px-4 py-10">
          <div className="animate-pop mb-6 text-center">
            <div className="mb-1 text-xs font-black uppercase tracking-widest text-teal-deep">The Kaimal Family · FamilyVerse</div>
            <h1 className="font-display text-3xl font-extrabold">You&apos;ve been invited 🎉</h1>
            <p className="mx-auto mt-2 max-w-md text-[14.5px] font-semibold leading-relaxed text-ink-soft">
              First, sign in or create an account — then we&apos;ll bring you right back here to
              introduce yourself to the family.
            </p>
          </div>
          <SignIn routing="hash" forceRedirectUrl={`/join/${code}`} signUpForceRedirectUrl={`/join/${code}`} />
        </main>
      );
    }
    const user = await currentUser();
    clerkEmail =
      user?.primaryEmailAddress?.emailAddress ?? user?.emailAddresses[0]?.emailAddress;
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10">
      <div className="animate-pop rounded-blob border-2 border-cream-deep bg-card p-6 shadow-puff-lg sm:p-8">
        <div className="mb-1 text-xs font-black uppercase tracking-widest text-teal-deep">The Kaimal Family · FamilyVerse</div>

        {done ? (
          <>
            <h1 className="font-display text-3xl font-extrabold">You&apos;re almost in! 🌱</h1>
            <p className="mt-3 text-[15px] font-semibold leading-relaxed text-ink-soft">
              Your request is with the family admins. Once someone approves you, your Pixar character
              takes its place on the tree and you&apos;ll get the full tour.
            </p>
            <p className="mt-4 text-[13px] font-bold text-ink-faint">
              (Demo: sign in as <Link href="/sign-in" className="text-teal-deep underline">Anichettan</Link> and approve yourself from the Admin dashboard.)
            </p>
          </>
        ) : !valid ? (
          <>
            <h1 className="font-display text-3xl font-extrabold">This invite has expired 🍂</h1>
            <p className="mt-3 text-[15px] font-semibold leading-relaxed text-ink-soft">
              Invite links are single-use to keep the family space private. Ask the family admin
              for a fresh one.
            </p>
            <Link href="/sign-in" className="mt-5 inline-block text-[14px] font-extrabold text-teal-deep hover:underline">
              Already a member? Sign in →
            </Link>
          </>
        ) : (
          <>
            <h1 className="font-display text-3xl font-extrabold">You&apos;ve been invited 🎉</h1>
            <p className="mt-2 mb-5 text-[14.5px] font-semibold leading-relaxed text-ink-soft">
              Tell the family who you are. An admin gives the final nod before you appear on the tree —
              that&apos;s what keeps this space family-only.
            </p>
            <Notice error={typeof sp.error === "string" ? sp.error : undefined} />
            <form action={joinWithInvite.bind(null, invite.code)} className="grid gap-4">
              <Field label="Full name">
                <input name="fullName" required className={inputCls} placeholder="Your name" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Gender">
                  <select name="gender" className={selectCls}>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </Field>
                <Field label="Date of birth">
                  <input name="birthDate" type="date" required className={inputCls} />
                </Field>
              </div>
              {clerkEmail ? (
                <p className="text-[13px] font-bold text-ink-faint">
                  Joining as <span className="text-teal-deep">{clerkEmail}</span> — your profile will be
                  linked to this account.
                </p>
              ) : (
                <Field label="Email">
                  <input name="email" type="email" className={inputCls} placeholder="you@example.com" />
                </Field>
              )}
              <Field label="How are you family?" hint="helps the admin approve you fast">
                <textarea name="bio" rows={2} className={inputCls + " resize-none"} placeholder="e.g. Divya's fiancé — we met at… long story, ask her." />
              </Field>
              <button className="mt-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-coral px-6 py-3 font-display text-base font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep">
                Ask to join the family
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
