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
          <p className="max-w-56 text-right text-[12.5px] font-bold leading-snug text-ink-faint">
            Drag to wander · scroll or pinch to zoom · tap a character to meet them
          </p>
        }
      />
      <TreeCanvas members={db.members} relationships={db.relationships} />
    </div>
  );
}
