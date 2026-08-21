// Expandable ATS score + AI feedback for an applicant row. Plain
// <details>/<summary> — no client JS needed for the expand/collapse.
export function AtsFeedback({
  score,
  matched,
  missing,
  suggestions,
}: {
  score: number | null;
  matched: string[] | null;
  missing: string[] | null;
  suggestions: string[] | null;
}) {
  if (score === null) return <span className="text-slate-400">—</span>;

  return (
    <details className="group">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5">
        <span className="font-medium text-slate-900">{score}</span>
        <span className="text-xs text-slate-400 underline group-open:hidden">details</span>
        <span className="hidden text-xs text-slate-400 underline group-open:inline">hide</span>
      </summary>
      <div className="mt-2 w-72 rounded-md bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
        {matched && matched.length > 0 && (
          <p className="mb-1.5">
            <span className="font-medium text-emerald-700">Matched:</span> {matched.join(", ")}
          </p>
        )}
        {missing && missing.length > 0 && (
          <p className="mb-1.5">
            <span className="font-medium text-red-700">Missing:</span> {missing.join(", ")}
          </p>
        )}
        {suggestions && suggestions.length > 0 && (
          <div>
            <p className="mb-1 font-medium text-slate-700">AI suggestions given to the student:</p>
            <ul className="ml-4 list-disc space-y-0.5">
              {suggestions.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
