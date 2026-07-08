"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-coral px-5 py-2.5 font-display text-[15px] font-bold text-white shadow-puff transition hover:-translate-y-0.5 hover:bg-coral-deep print:hidden"
    >
      🖨️ Print / save as PDF
    </button>
  );
}
