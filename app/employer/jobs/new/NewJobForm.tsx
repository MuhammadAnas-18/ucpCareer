"use client";

import { useActionState } from "react";
import { createJobPostingAction, type JobFormState } from "@/app/actions/jobs";
import { SubmitButton } from "@/components/SubmitButton";
import type { Faculty } from "@/lib/types";

export function NewJobForm({ faculties }: { faculties: Faculty[] }) {
  const [state, formAction] = useActionState<JobFormState, FormData>(createJobPostingAction, null);
  const fieldErrors = state && "fieldErrors" in state ? state.fieldErrors : {};

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6">
      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Title
        <input name="title" required className="rounded-md border border-slate-300 px-3 py-2" />
        {fieldErrors.title && <span className="text-xs text-red-600">{fieldErrors.title}</span>}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Description
        <textarea
          name="description"
          required
          rows={5}
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.description && (
          <span className="text-xs text-red-600">{fieldErrors.description}</span>
        )}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Eligibility criteria
        <textarea
          name="eligibilityCriteria"
          rows={3}
          className="rounded-md border border-slate-300 px-3 py-2"
        />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Type
          <select name="jobType" defaultValue="job" className="rounded-md border border-slate-300 px-3 py-2">
            <option value="job">Job</option>
            <option value="internship">Internship</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Faculty
          <select
            name="facultyId"
            defaultValue=""
            className="rounded-md border border-slate-300 px-3 py-2"
          >
            <option value="">All faculties</option>
            {faculties.map((f) => (
              <option key={f.id} value={String(f.id)}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm">
        Location
        <input name="location" className="rounded-md border border-slate-300 px-3 py-2" />
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Start date
          <input
            type="date"
            name="startDate"
            required
            className="rounded-md border border-slate-300 px-3 py-2"
          />
          {fieldErrors.startDate && (
            <span className="text-xs text-red-600">{fieldErrors.startDate}</span>
          )}
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Application deadline
          <input
            type="date"
            name="endDate"
            required
            className="rounded-md border border-slate-300 px-3 py-2"
          />
          {fieldErrors.endDate && <span className="text-xs text-red-600">{fieldErrors.endDate}</span>}
        </label>
      </div>

      <p className="text-xs text-slate-500">This posting will be reviewed by the CSO before it goes live.</p>

      <SubmitButton pendingText="Submitting…">Submit for approval</SubmitButton>
    </form>
  );
}
