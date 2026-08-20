"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { createAdminSchema } from "@/lib/validations";
import { requireRole } from "@/lib/auth-guard";

export async function reviewEmployerAction(employerId: number, status: "approved" | "rejected") {
  const { supabase, user } = await requireRole("admin");

  const { error } = await supabase
    .from("employers")
    .update({ status, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", employerId);

  if (error) throw new Error(error.message);
  revalidatePath("/admin/employers");
  revalidatePath("/admin");
}

export async function updateJobStatusAction(jobId: number, status: "approved" | "rejected") {
  const { supabase, user } = await requireRole("admin");

  const { error } = await supabase
    .from("job_postings")
    .update({ status, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
    .eq("id", jobId);

  if (error) throw new Error(error.message);
  revalidatePath("/admin/jobs");
  revalidatePath("/admin");
  revalidatePath("/jobs");
}

export type CreateAdminState =
  | { error: string }
  | { fieldErrors: Record<string, string> }
  | { success: true }
  | null;

export async function createAdminAction(
  _prevState: CreateAdminState,
  formData: FormData
): Promise<CreateAdminState> {
  await requireRole("admin"); // throws/redirects if caller isn't an admin

  const parsed = createAdminSchema.safeParse({
    fullName: formData.get("fullName"),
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

  const { fullName, email, password } = parsed.data;
  const service = createServiceClient();

  // No invite email, no magic link — the new admin's password is set here
  // directly and the account is usable immediately.
  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError) {
    return { error: createError.message };
  }

  // handle_new_user clamps new signups to role 'student'; promote explicitly
  // with the service-role key (the only key prevent_role_escalation allows
  // a role change for).
  const { error: promoteError } = await service
    .from("profiles")
    .update({ role: "admin", full_name: fullName })
    .eq("id", created.user.id);

  if (promoteError) {
    return { error: `Account created but promotion failed: ${promoteError.message}` };
  }

  revalidatePath("/admin/admins");
  return { success: true };
}
