"use client";

import { useActionState } from "react";
import { employerSignupAction, type ActionState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";

export function EmployerSignupForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(employerSignupAction, null);
  const fieldErrors = state && "fieldErrors" in state ? state.fieldErrors : {};

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Company name
        <input
          type="text"
          name="companyName"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.companyName && (
          <span className="text-xs text-red-600">{fieldErrors.companyName}</span>
        )}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Company website
        <input
          type="url"
          name="website"
          placeholder="https://example.com"
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.website && <span className="text-xs text-red-600">{fieldErrors.website}</span>}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Contact person
        <input
          type="text"
          name="contactPerson"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.contactPerson && (
          <span className="text-xs text-red-600">{fieldErrors.contactPerson}</span>
        )}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Contact phone
        <input
          type="tel"
          name="contactPhone"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.contactPhone && (
          <span className="text-xs text-red-600">{fieldErrors.contactPhone}</span>
        )}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Work email
        <input
          type="email"
          name="email"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
        {fieldErrors.email && <span className="text-xs text-red-600">{fieldErrors.email}</span>}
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

      <p className="text-xs text-slate-500">
        Your account and any job postings are reviewed by the CSO before going live.
      </p>

      <SubmitButton pendingText="Creating account…">Create account</SubmitButton>
    </form>
  );
}
