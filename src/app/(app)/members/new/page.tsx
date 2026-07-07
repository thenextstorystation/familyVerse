import { redirect } from "next/navigation";
import { requireMember } from "@/lib/session";
import { createProfile } from "@/lib/actions";
import { Card, PageHeader } from "@/components/ui";
import { Field, inputCls, Notice, selectCls } from "@/components/forms";

export default async function NewMemberPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const me = await requireMember();
  if (me.role !== "admin") redirect("/members");
  const sp = await searchParams;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        kicker="Admin · on someone's behalf"
        title="Add a family member"
      />
      <p className="-mt-3 mb-5 text-[14.5px] font-semibold text-ink-soft">
        For elderly relatives who won&apos;t sign in themselves, and for ancestors who should live on the tree.
        The profile is active immediately; map their family links right after.
      </p>

      <Notice error={typeof sp.error === "string" ? sp.error : undefined} />

      <form action={createProfile} className="space-y-5">
        <Card>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2">
              <input name="fullName" required className={inputCls} placeholder="e.g. Kalyani Amma" />
            </Field>
            <Field label="Gender">
              <select name="gender" className={selectCls}>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </Field>
            <Field label="Date of birth">
              <input name="birthDate" type="date" required className={inputCls} />
            </Field>
            <Field label="Date of passing" hint="leave empty if living">
              <input name="deathDate" type="date" className={inputCls} />
            </Field>
            <Field label="Hometown">
              <input name="hometown" className={inputCls} placeholder="e.g. Tripunithura, Kerala" />
            </Field>
            <Field label="Short bio" className="sm:col-span-2">
              <textarea name="bio" rows={3} className={inputCls + " resize-none"} placeholder="A line or two the family will smile at." />
            </Field>
          </div>
        </Card>
        <button className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-coral px-6 py-3 font-display text-base font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep">
          Create profile
        </button>
      </form>
    </div>
  );
}
