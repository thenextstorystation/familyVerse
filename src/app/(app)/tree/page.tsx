import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { TreeCanvas } from "@/components/TreeCanvas";
import { PageHeader } from "@/components/ui";

export default async function TreePage() {
  await requireMember();
  const db = await readDb();
  return (
    <div>
      <PageHeader
        kicker="The Kaimal Family"
        title="Family Tree"
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/relation"
              className="rounded-2xl border-2 border-cream-deep bg-card px-3.5 py-2 text-[13px] font-extrabold text-teal-deep shadow-puff transition hover:-translate-y-0.5 hover:border-teal"
            >
              🧭 Related how?
            </Link>
            <Link
              href="/tree/poster"
              className="rounded-2xl border-2 border-cream-deep bg-card px-3.5 py-2 text-[13px] font-extrabold text-teal-deep shadow-puff transition hover:-translate-y-0.5 hover:border-teal"
            >
              🖼️ Poster
            </Link>
          </div>
        }
      />
      <TreeCanvas members={db.members} relationships={db.relationships} />
    </div>
  );
}
