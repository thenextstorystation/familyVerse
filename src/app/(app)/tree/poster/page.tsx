import Link from "next/link";
import { readDb } from "@/lib/store";
import { requireMember } from "@/lib/session";
import { layoutTree } from "@/lib/family";
import { PixarAvatar } from "@/components/PixarAvatar";
import { PrintButton } from "@/components/PrintButton";
import { GEN_COLORS } from "@/lib/format";

/**
 * High-resolution family tree poster (req: printable tree poster).
 * Pure SVG — prints crisply at any size; use the browser's
 * "Save as PDF" for the digital keepsake.
 */
export default async function PosterPage() {
  await requireMember();
  const db = await readDb();
  const layout = layoutTree(db.members, db.relationships);
  const PAD = 60;
  const HEADER = 150;
  const W = layout.width + PAD * 2;
  const H = layout.height + PAD * 2 + HEADER;

  return (
    <div className="print:m-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <div className="mb-1 text-xs font-black uppercase tracking-widest text-teal-deep">Suitable for framing</div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Family Tree Poster</h1>
          <p className="mt-1 text-[13.5px] font-semibold text-ink-faint">
            Tip: print landscape on A3 (or save as PDF and take it to the print shop).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/tree" className="rounded-2xl border-2 border-cream-deep bg-card px-4 py-2 text-[13.5px] font-extrabold text-teal-deep shadow-puff transition hover:-translate-y-0.5 hover:border-teal">
            ← Back
          </Link>
          <PrintButton />
        </div>
      </div>

      <div className="overflow-hidden rounded-blob border-2 border-cream-deep bg-card shadow-puff-lg print:rounded-none print:border-0 print:shadow-none">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="The Kaimal family tree poster">
          {/* backdrop */}
          <defs>
            <linearGradient id="posterbg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dff1f7" />
              <stop offset="55%" stopColor="#fff8ec" />
              <stop offset="100%" stopColor="#ffefd4" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="url(#posterbg)" />
          <rect x="14" y="14" width={W - 28} height={H - 28} rx="24" fill="none" stroke="#e79415" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />

          {/* header */}
          <text x={W / 2} y={78} textAnchor="middle" fontFamily="var(--font-baloo)" fontWeight="800" fontSize="52" fill="#33261d">
            The Kaimal Family
          </text>
          <text x={W / 2} y={112} textAnchor="middle" fontFamily="var(--font-nunito)" fontWeight="700" fontSize="19" fill="#6b5a4e">
            Four generations, one tharavad · FamilyVerse · 2026
          </text>

          <g transform={`translate(${PAD}, ${PAD + HEADER})`}>
            {/* edges */}
            {layout.edges.map((e, i) =>
              e.kind === "couple" ? (
                <g key={i}>
                  <path d={`M ${e.x1} ${e.y1} L ${e.x2} ${e.y2}`} stroke="#e8a5b8" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 9" />
                  <text x={(e.x1 + e.x2) / 2} y={(e.y1 + e.y2) / 2 + 5} textAnchor="middle" fontSize="14">❤️</text>
                </g>
              ) : (
                <path key={i} d={`M ${e.x1} ${e.y1} C ${e.x1} ${e.midY} ${e.x2} ${e.midY} ${e.x2} ${e.y2}`} stroke="#8fc7bb" strokeWidth="3" fill="none" strokeLinecap="round" />
              ),
            )}

            {/* nodes */}
            {layout.nodes.map((n) => {
              const m = n.member;
              const size = n.gen >= 3 ? 78 : 88;
              return (
                <g key={m.id} transform={`translate(${n.x - size / 2}, ${n.y - size / 2 - 6})`}>
                  <PixarAvatar member={m} size={size} ring={GEN_COLORS[n.gen % GEN_COLORS.length]} />
                  <text x={size / 2} y={size + 20} textAnchor="middle" fontFamily="var(--font-nunito)" fontWeight="800" fontSize="15.5" fill="#33261d">
                    {m.nickname ?? m.fullName.split(" ")[0]}
                  </text>
                  <text x={size / 2} y={size + 37} textAnchor="middle" fontFamily="var(--font-nunito)" fontWeight="700" fontSize="11.5" fill="#9c8b7d">
                    {m.deathDate
                      ? `${new Date(m.birthDate).getFullYear()} – ${new Date(m.deathDate).getFullYear()}`
                      : `b. ${new Date(m.birthDate).getFullYear()}`}
                  </text>
                </g>
              );
            })}
          </g>

          {/* footer legend */}
          <text x={W / 2} y={H - 30} textAnchor="middle" fontFamily="var(--font-nunito)" fontWeight="700" fontSize="13" fill="#9c8b7d">
            ❤️ married · lines flow from parents to children · halos for those we remember
          </text>
        </svg>
      </div>
    </div>
  );
}
