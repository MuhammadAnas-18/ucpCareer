"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { edgeFunctionUrl } from "@/lib/edge-functions";
import type { AtsResult } from "@/lib/types";

export type ApplyState = { error: string } | { success: true; ats: AtsResult | null } | null;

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

  // Real-time feedback: score the resume against this job as part of
  // applying, and save the result — not just resume_path. Scoring runs
  // through the same score-resume Edge Function the standalone "Check my
  // resume" modal uses, called server-side with the student's own session
  // token so its auth/RLS checks apply identically. A scoring failure
  // (n8n down, bad response, etc.) must never block the application
  // itself — the resume is already uploaded — so this degrades gracefully
  // to ats: null rather than surfacing as an error.
  let ats: AtsResult | null = null;
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      const atsForm = new FormData();
      atsForm.append("job_posting_id", String(jobPostingId));
      atsForm.append("resume_file", file, file.name);

      const atsRes = await fetch(edgeFunctionUrl("score-resume"), {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: atsForm,
      });
      if (atsRes.ok) {
        const result = (await atsRes.json()) as AtsResult;
        if (typeof result.ats_score === "number") ats = result;
      }
    }
  } catch (err) {
    console.error("applyAction: ATS scoring failed, continuing without it:", err);
  }

  const { error: updateError } = await supabase
    .from("applications")
    .update({
      resume_path: path,
      ...(ats && {
        ats_score: ats.ats_score,
        matched_keywords: ats.matched_keywords,
        missing_keywords: ats.missing_keywords,
        ats_suggestions: ats.suggestions,
      }),
    })
    .eq("id", application.id);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath(`/jobs/${jobPostingId}`);
  return { success: true, ats };
}
