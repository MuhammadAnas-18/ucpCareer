const STYLES: Record<string, { pill: string; dot: string }> = {
  pending: { pill: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200", dot: "bg-amber-500" },
  approved: {
    pill: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    dot: "bg-emerald-500",
  },
  rejected: { pill: "bg-red-50 text-red-800 ring-1 ring-inset ring-red-200", dot: "bg-red-500" },
};

const DEFAULT_STYLE = { pill: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200", dot: "bg-slate-400" };

export function StatusPill({ status }: { status: string }) {
  const style = STYLES[status] ?? DEFAULT_STYLE;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}
