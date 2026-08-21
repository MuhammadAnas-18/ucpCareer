"use client";

import { useActionState } from "react";
import { applyAction, type ApplyState } from "@/app/actions/applications";
import { SubmitButton } from "@/components/SubmitButton";

export function ApplyForm({ jobPostingId }: { jobPostingId: number }) {
  const applyWithId = applyAction.bind(null, jobPostingId);
  const [state, formAction] = useActionState<ApplyState, FormData>(applyWithId, null);

  if (state && "success" in state) {
    return (
      <div className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5">
        <p className="rounded-md bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Application submitted! You can track it from your email once the employer reviews it.
        </p>

        {state.ats ? (
          <div className="flex flex-col gap-3 text-sm">
            <h2 className="font-semibold">How your resume matched this job</h2>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">{state.ats.ats_score}</span>
              <span className="text-slate-500">/ 100 match score</span>
            </div>
            <div>
              <p className="font-medium text-emerald-700">Matched keywords</p>
              <p className="text-slate-600">{state.ats.matched_keywords.join(", ") || "—"}</p>
            </div>
            <div>
              <p className="font-medium text-red-700">Missing keywords</p>
              <p className="text-slate-600">{state.ats.missing_keywords.join(", ") || "—"}</p>
            </div>
            <div>
              <p className="font-medium">Suggestions</p>
              <ul className="list-inside list-disc text-slate-600">
                {state.ats.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Resume match scoring wasn&apos;t available right now, but your application was saved.
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="font-semibold">Apply</h2>
      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      <label className="flex flex-col gap-1 text-sm">
        Resume (PDF, max 5MB)
        <input
          type="file"
          name="resume"
          accept="application/pdf"
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </label>
      <SubmitButton pendingText="Submitting & scoring…">Submit application</SubmitButton>
    </form>
  );
}
