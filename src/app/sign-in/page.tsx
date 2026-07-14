import { redirect } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import { authMode } from "@/lib/auth-config";
import { readDb } from "@/lib/store";
import { getSessionMember } from "@/lib/session";
import { signIn } from "@/lib/actions";
import { PixarAvatar } from "@/components/PixarAvatar";
import { generations } from "@/lib/family";
import { GEN_COLORS } from "@/lib/format";

export default async function SignInPage() {
  if (authMode() === "clerk") return <ClerkSignInPage />;
  const me = await getSessionMember();
  if (me) redirect("/");
  const db = await readDb();
  const gens = generations(db.members, db.relationships);
  const active = db.members.filter((m) => m.status === "active" && !m.deathDate);
  const featured = ["anil", "anjali", "sarada", "suresh", "divya", "ishani"];
  const sorted = [...active].sort((a, b) => {
    const fa = featured.indexOf(a.id), fb = featured.indexOf(b.id);
    if (fa !== -1 || fb !== -1) return (fa === -1 ? 99 : fa) - (fb === -1 ? 99 : fb);
    return a.fullName.localeCompare(b.fullName);
  });

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-4 py-10">
      <div className="animate-pop text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-amber bg-amber-soft px-4 py-1.5 text-xs font-black uppercase tracking-widest text-amber-deep">
          Private · Invite-only · Family-only
        </div>
        <h1 className="font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
          Family<span className="text-coral">Verse</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-lg font-semibold text-ink-soft">
          The Kaimal family as a living, animated world — tree, events, polls and funds, all in one warm place.
        </p>
        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-ink-faint">
          Demo sign-in · pick who you are
        </p>
      </div>

      <div className="mt-8 grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
        {sorted.map((m, i) => (
          <form key={m.id} action={signIn}>
            <input type="hidden" name="memberId" value={m.id} />
            <button
              className="animate-pop group flex w-full cursor-pointer items-center gap-3 rounded-blob border-2 border-cream-deep bg-card p-3 text-left shadow-puff transition-all hover:-translate-y-1 hover:border-teal hover:shadow-puff-lg"
              style={{ animationDelay: `${Math.min(i * 45, 500)}ms` }}
            >
              <PixarAvatar member={m} size={52} ring={GEN_COLORS[gens.get(m.id) ?? 0]} className="transition-transform group-hover:scale-105" />
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[15px] font-extrabold">{m.nickname ?? m.fullName.split(" ")[0]}</span>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-ink-faint">
                  {m.role}
                </span>
              </span>
            </button>
          </form>
        ))}
      </div>

      <p className="mt-8 max-w-md text-center text-[13px] font-semibold leading-relaxed text-ink-faint">
        In production this screen is Google / email sign-in with admin approval before you appear on the tree.
        The demo lets you hop between family members to try every role.
      </p>
    </main>
  );
}

async function ClerkSignInPage() {
  const { auth } = await import("@clerk/nextjs/server");
  const { userId } = await auth();
  if (userId) {
    const me = await getSessionMember();
    // Signed in with Clerk but matched to no active member → invite required.
    redirect(me ? "/" : "/invite-required");
  }
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col items-center justify-center px-4 py-10">
      <div className="animate-pop text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-amber bg-amber-soft px-4 py-1.5 text-xs font-black uppercase tracking-widest text-amber-deep">
          Private · Invite-only · Family-only
        </div>
        <h1 className="font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
          Family<span className="text-coral">Verse</span>
        </h1>
        <p className="mx-auto mt-3 max-w-md text-lg font-semibold text-ink-soft">
          The Kaimal family as a living, animated world — tree, events, polls and funds, all in one warm place.
        </p>
      </div>
      <div className="mt-8">
        <SignIn routing="hash" />
      </div>
    </main>
  );
}
