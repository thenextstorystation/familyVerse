import { redirect } from "next/navigation";
import { authMode } from "@/lib/auth-config";
import { getSessionMember } from "@/lib/session";
import { readDb } from "@/lib/store";
import { Nav } from "@/components/Nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await getSessionMember();
  if (!me) redirect("/sign-in");
  const db = await readDb();
  const notifications = db.notifications
    .filter((n) => n.memberId === me.id)
    .slice(0, 12);

  return (
    <div className="min-h-dvh">
      <Nav me={me} notifications={notifications} clerkMode={authMode() === "clerk"} />
      <main className="px-4 pb-24 pt-16 lg:ml-60 lg:px-8 lg:pb-10 lg:pt-8">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
