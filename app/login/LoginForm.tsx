"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type ActionState } from "@/app/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";

export function LoginForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(loginAction, null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state && "error" in state && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Email
        <input
          type="email"
          name="email"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Password
        <input
          type="password"
          name="password"
          required
          className="rounded-md border border-slate-300 px-3 py-2"
        />
      </label>

      <SubmitButton pendingText="Signing in…">Log in</SubmitButton>

      <p className="text-center text-sm text-slate-600">
        Not registered yet?{" "}
        <Link href="/signup/student" className="font-medium text-slate-900 underline">
          Student sign-up
        </Link>{" "}
        ·{" "}
        <Link href="/signup/employer" className="font-medium text-slate-900 underline">
          Employer sign-up
        </Link>
      </p>
    </form>
  );
}
