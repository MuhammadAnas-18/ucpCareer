"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  employerSignupSchema,
  loginSchema,
  studentSignupSchema,
} from "@/lib/validations";
import type { Role } from "@/lib/types";

export type ActionState = { error: string } | { fieldErrors: Record<string, string> } | null;

function roleHome(role: Role) {
  if (role === "admin") return "/admin";
  if (role === "employer") return "/employer";
  return "/jobs";
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { error: "Incorrect email or password." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  redirect(roleHome((profile?.role as Role) ?? "student"));
}

export async function studentSignupAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = studentSignupSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    facultyId: formData.get("facultyId"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { fieldErrors };
  }

  const { fullName, email, password, facultyId } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role: "student", full_name: fullName, faculty_id: String(facultyId) },
    },
  });

  if (error) {
    return { error: error.message };
  }
  if (!data.session) {
    return {
      error:
        "Account created, but no session was returned. Ask an admin to disable \"Confirm email\" in Supabase Auth settings, then sign in.",
    };
  }

  redirect("/jobs");
}

export async function employerSignupAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = employerSignupSchema.safeParse({
    companyName: formData.get("companyName"),
    website: formData.get("website"),
    contactPerson: formData.get("contactPerson"),
    contactPhone: formData.get("contactPhone"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { fieldErrors };
  }

  const { companyName, website, contactPerson, contactPhone, email, password } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role: "employer", full_name: contactPerson },
    },
  });

  if (error) {
    return { error: error.message };
  }
  if (!data.session || !data.user) {
    return {
      error:
        "Account created, but no session was returned. Ask an admin to disable \"Confirm email\" in Supabase Auth settings, then sign in.",
    };
  }

  const { error: employerError } = await supabase.from("employers").insert({
    user_id: data.user.id,
    company_name: companyName,
    website: website || null,
    contact_person: contactPerson,
    contact_phone: contactPhone,
  });

  if (employerError) {
    return { error: `Account created, but employer profile failed: ${employerError.message}` };
  }

  redirect("/employer");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
