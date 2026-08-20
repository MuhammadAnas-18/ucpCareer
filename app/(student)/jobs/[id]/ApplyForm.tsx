"use client";

import { useActionState } from "react";
import { applyAction, type ApplyState } from "@/app/actions/applications";
import { SubmitButton } from "@/components/SubmitButton";

export function ApplyForm({ jobPostingId }: { jobPostingId: number }) {
  const applyWithId = applyAction.bind(null, jobPostingId);
  const [state, formAction] = useActionState<ApplyState, FormData>(applyWithId, null);

  if (state && "success" in state) {
    return (
      <p className="rounded-md bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
        Application submitted! You can track it from your email once the employer reviews it.
      </p>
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
      <SubmitButton pendingText="Submitting…">Submit application</SubmitButton>
    </form>
  );
}
