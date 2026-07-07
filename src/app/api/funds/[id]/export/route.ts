import { NextRequest } from "next/server";
import { readDb } from "@/lib/store";
import { getSessionMember } from "@/lib/session";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const me = await getSessionMember();
  if (!me) return new Response("Sign in first", { status: 401 });
  const { id } = await ctx.params;
  const db = await readDb();
  const fund = db.funds.find((f) => f.id === id);
  if (!fund) return new Response("Not found", { status: 404 });

  const byId = new Map(db.members.map((m) => [m.id, m]));
  const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const rows = [
    ["Date", "Kind", "Who/Payee", "Amount (INR)", "Mode", "Category", "Note", "Recorded by"].join(","),
    ...db.txns
      .filter((t) => t.fundId === id)
      .map((t) =>
        [
          t.date,
          t.kind,
          esc(t.memberId ? byId.get(t.memberId)?.fullName ?? t.memberId : t.payee ?? ""),
          String(t.kind === "expense" ? -t.amount : t.amount),
          t.mode ?? "",
          esc(t.category ?? ""),
          esc(t.note ?? ""),
          esc(byId.get(t.recordedBy)?.fullName ?? t.recordedBy),
        ].join(","),
      ),
  ];

  return new Response(rows.join("\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${fund.id}-ledger.csv"`,
    },
  });
}
