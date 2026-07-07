import { redirect } from "next/navigation";
import { requireMember } from "@/lib/session";
import { createPoll } from "@/lib/actions";
import { Card, PageHeader } from "@/components/ui";
import { Field, inputCls, Notice } from "@/components/forms";

export default async function NewPollPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireMember();
  if (me.role !== "admin") redirect("/polls");
  const sp = await searchParams;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader kicker="Admin" title="Start a poll" />
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />

      <form action={createPoll} className="space-y-5">
        <Card>
          <div className="grid gap-4">
            <Field label="Question">
              <input name="question" required className={inputCls} placeholder="e.g. Vishu 2027 — sadya at home or restaurant?" />
            </Field>
            <Field label="Options" hint="one per line, 2–6">
              <textarea
                name="options"
                rows={4}
                required
                className={inputCls + " resize-none"}
                placeholder={"Sadya at the tharavad\nKaimal's Kitchen private hall\nPotluck at Anil's"}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Voting closes">
                <input name="deadline" type="datetime-local" required className={inputCls} />
              </Field>
              <label className="flex cursor-pointer items-center gap-3 self-end pb-1">
                <input type="checkbox" name="multi" className="h-5 w-5 accent-[#14998c]" />
                <span className="text-[14px] font-extrabold text-ink-soft">Allow picking two options</span>
              </label>
            </div>
          </div>
        </Card>
        <button className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-coral px-6 py-3 font-display text-base font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep">
          Open the poll
        </button>
      </form>
    </div>
  );
}
