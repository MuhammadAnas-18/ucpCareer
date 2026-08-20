"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ApplyState = { error: string } | { success: true } | null;

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export async function applyAction(
  jobPostingId: number,
  _prevState: ApplyState,
  formData: FormData
): Promise<ApplyState> {
  const file = formData.get("resume");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Attach your resume (PDF)." };
  }
  if (file.type !== "application/pdf") {
    return { error: "Resume must be a PDF file." };
  }
  if (file.size > MAX_RESUME_BYTES) {
    return { error: "Resume must be smaller than 5MB." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Insert first so we get the DB-generated application id the storage path
  // convention ({student_id}/{application_id}.pdf) requires.
  const { data: application, error: insertError } = await supabase
    .from("applications")
    .insert({ student_id: user.id, job_posting_id: jobPostingId, resume_path: "pending" })
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      return { error: "You've already applied to this job." };
    }
    return { error: insertError.message };
  }

  const path = `${user.id}/${application.id}.pdf`;
  const { error: uploadError } = await supabase.storage.from("resumes").upload(path, file, {
    contentType: "application/pdf",
    upsert: true,
  });

  if (uploadError) {
    await supabase.from("applications").delete().eq("id", application.id);
    return { error: `Upload failed: ${uploadError.message}` };
  }

  const { error: updateError } = await supabase
    .from("applications")
    .update({ resume_path: path })
    .eq("id", application.id);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath(`/jobs/${jobPostingId}`);
  return { success: true };
}
