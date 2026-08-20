"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { jobPostingSchema } from "@/lib/validations";

export type JobFormState =
  | { error: string }
  | { fieldErrors: Record<string, string> }
  | null;

export async function createJobPostingAction(
  _prevState: JobFormState,
  formData: FormData
): Promise<JobFormState> {
  const parsed = jobPostingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    eligibilityCriteria: formData.get("eligibilityCriteria"),
    jobType: formData.get("jobType"),
    location: formData.get("location"),
    facultyId: formData.get("facultyId") || undefined,
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: employer } = await supabase
    .from("employers")
    .select("id, status")
    .eq("user_id", user.id)
    .single();

  if (!employer || employer.status !== "approved") {
    return { error: "Your employer account must be approved before you can post jobs." };
  }

  const {
    title,
    description,
    eligibilityCriteria,
    jobType,
    location,
    facultyId,
    startDate,
    endDate,
  } = parsed.data;

  const { error } = await supabase.from("job_postings").insert({
    employer_id: employer.id,
    title,
    description,
    eligibility_criteria: eligibilityCriteria || null,
    job_type: jobType,
    location: location || null,
    faculty_id: facultyId ?? null,
    start_date: startDate,
    end_date: endDate,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/employer");
  redirect("/employer");
}
