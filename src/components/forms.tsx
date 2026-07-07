/** Server-rendered form primitives shared by the create/edit screens. */

export const inputCls =
  "w-full rounded-xl border-2 border-cream-deep bg-card px-3.5 py-2.5 text-[15px] font-semibold text-ink outline-none transition placeholder:text-ink-faint focus:border-teal";

export const selectCls = inputCls + " cursor-pointer";

export function Field({ label, hint, children, className = "" }: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`grid gap-1.5 ${className}`}>
      <span className="text-[12px] font-black uppercase tracking-widest text-ink-faint">
        {label}
        {hint && <span className="ml-2 font-bold normal-case tracking-normal text-ink-faint/80">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Notice({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={`mb-5 rounded-2xl border-2 px-4 py-3 text-[14.5px] font-extrabold ${
        error ? "border-coral/50 bg-coral-soft text-coral-deep" : "border-teal/40 bg-teal-soft text-teal-deep"
      }`}
    >
      {error ?? success}
    </div>
  );
}
