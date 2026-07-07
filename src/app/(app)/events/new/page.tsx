import { redirect } from "next/navigation";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { createEvent } from "@/lib/actions";
import { Card, PageHeader } from "@/components/ui";
import { Field, inputCls, Notice, selectCls } from "@/components/forms";

export default async function NewEventPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireMember();
  if (me.role !== "admin") redirect("/events");
  const sp = await searchParams;
  const db = await readDb();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader kicker="Admin" title="Create an event" />
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />

      <form action={createEvent} className="space-y-5">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" className="sm:col-span-2">
              <input name="title" required className={inputCls} placeholder="e.g. Vishu Breakfast 2027" />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <textarea name="description" rows={3} className={inputCls + " resize-none"} placeholder="What, why, and what to bring." />
            </Field>
            <Field label="Date & time">
              <input name="start" type="datetime-local" required className={inputCls} />
            </Field>
            <Field label="Location">
              <input name="location" className={inputCls} placeholder="e.g. The tharavad house" />
            </Field>
            <Field label="Map link" className="sm:col-span-2">
              <input name="mapUrl" type="url" className={inputCls} placeholder="https://maps.google.com/…" />
            </Field>
          </div>
        </Card>

        <Card tone="amber">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" name="isGetTogether" className="mt-1 h-5 w-5 accent-[#14998c]" />
            <span>
              <span className="block font-display text-[15.5px] font-bold">This is a get-together</span>
              <span className="block text-[13px] font-semibold text-ink-soft">
                Unlocks the planning workspace: day schedule, activity committees, assignments and checklists.
              </span>
            </span>
          </label>
          <Field label="Link a fund" hint="its expenses roll into the event budget" className="mt-4 max-w-xs">
            <select name="fundId" className={selectCls} defaultValue="">
              <option value="">No fund</option>
              {db.funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </Field>
        </Card>

        <button className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-coral px-6 py-3 font-display text-base font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep">
          Create event & tell the family
        </button>
      </form>
    </div>
  );
}
