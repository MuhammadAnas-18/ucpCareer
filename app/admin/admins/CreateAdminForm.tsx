"use client";

import { useActionState } from "react";
import { createAdminAction, type CreateAdminState } from "@/app/actions/admin";
import { SubmitButton } from "@/components/SubmitButton";

export function CreateAdminForm() {
  const [state, formAction] = useActionState<CreateAdminState, FormData>(createAdminAction, null);
  const fieldErrors = state && "fieldErrors" in state ? state.fieldErrors : {};

  if (state && "success" in state) {
    return (
      <p className="rounded-md bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
        Admin account created. Share the password with them directly — there&apos;s no invite
        email or magic link.
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6">
      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Full name
        <input name="fullName" required className="rounded-md border border-slate-300 px-3 py-2" />
        {fieldErrors.fullName && <span className="text-xs text-red-600">{fieldErrors.fullName}</span>}
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Email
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
        The account is created immediately with this password — no invite email, no magic link.
      </p>

      <SubmitButton pendingText="Creating…">Create admin</SubmitButton>
    </form>
  );
}
