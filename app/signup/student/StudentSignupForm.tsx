"use client";

import { useActionState } from "react";
import { studentSignupAction, type ActionState } from "@/app/actions/auth";
import { STUDENT_EMAIL_DOMAIN } from "@/lib/validations";
import { SubmitButton } from "@/components/SubmitButton";
import type { Faculty } from "@/lib/types";

export function StudentSignupForm({ faculties }: { faculties: Faculty[] }) {
  const [state, formAction] = useActionState<ActionState, FormData>(studentSignupAction, null);
  const fieldErrors = state && "fieldErrors" in state ? state.fieldErrors : {};

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Full name
        <input
          type="text"
          name="fullName"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.fullName && <span className="text-xs text-red-600">{fieldErrors.fullName}</span>}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Email ({STUDENT_EMAIL_DOMAIN})
        <input
          type="email"
          name="email"
          required
          placeholder={`you${STUDENT_EMAIL_DOMAIN}`}
          pattern={`.+${STUDENT_EMAIL_DOMAIN.replaceAll(".", "\\.")}$`}
          title={`Must be a ${STUDENT_EMAIL_DOMAIN} address`}
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.email && <span className="text-xs text-red-600">{fieldErrors.email}</span>}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Faculty
        <select
          name="facultyId"
          required
          defaultValue=""
          className="rounded-md border border-slate-300 px-3 py-2"
        >
          <option value="" disabled>
            Select your faculty
          </option>
          {faculties.map((f) => (
            <option key={f.id} value={String(f.id)}>
              {f.name}
            </option>
          ))}
        </select>
        {fieldErrors.facultyId && <span className="text-xs text-red-600">{fieldErrors.facultyId}</span>}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Password
        <input
          type="password"
          name="password"
          required
          minLength={8}
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.password && <span className="text-xs text-red-600">{fieldErrors.password}</span>}
      </label>

      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
    </form>
  );
}
