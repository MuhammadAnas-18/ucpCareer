// score-resume — proxies a student's resume + a job's JD to the n8n ATS
// scoring workflow, so the n8n webhook URL never reaches the browser.
//
// Input: multipart/form-data { job_posting_id, resume_file }
// Auth: required, caller must be a 'student' (checked via profiles table,
// under RLS, using the caller's own JWT — never the service-role key here).
// Output: the n8n response body verbatim — { ats_score, matched_keywords,
// missing_keywords, suggestions }.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing Authorization header" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return json({ error: "Unauthorized" }, 401);

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (profile?.role !== "student") return json({ error: "Forbidden" }, 403);

    const formData = await req.formData();
    const jobPostingId = formData.get("job_posting_id");
    const resumeFile = formData.get("resume_file");
    if (!jobPostingId || !(resumeFile instanceof File)) {
      return json({ error: "job_posting_id and resume_file are required" }, 400);
    }

    const { data: job, error: jobError } = await supabase
      .from("job_postings")
      .select("title, description")
      .eq("id", Number(jobPostingId))
      .eq("status", "approved")
      .single();
    if (jobError || !job) return json({ error: "Job posting not found" }, 404);

    const webhookUrl = Deno.env.get("N8N_ATS_WEBHOOK_URL");
    if (!webhookUrl) return json({ error: "ATS service is not configured" }, 500);

    const forwardForm = new FormData();
    forwardForm.append("job_title", job.title);
    forwardForm.append("job_description", job.description);
    forwardForm.append("resume", resumeFile, resumeFile.name);

    const n8nRes = await fetch(webhookUrl, { method: "POST", body: forwardForm });
    if (!n8nRes.ok) {
      return json({ error: `ATS service returned ${n8nRes.status}` }, 502);
    }

    const raw = await n8nRes.json();
    // Tolerate n8n's actual response shape rather than requiring an exact
    // match: a Basic LLM Chain node's parsed output commonly lands under an
    // "output" field, and a Respond to Webhook node set to "All Incoming
    // Items" wraps that in an array.
    const first = Array.isArray(raw) ? raw[0] : raw;
    const result = first?.output ?? first;

    if (typeof result?.ats_score !== "number") {
      console.error("score-resume: unrecognized n8n response shape:", raw);
      return json({ error: "ATS service returned an unexpected response" }, 502);
    }
    return json(result, 200);
  } catch (err) {
    console.error("score-resume error:", err);
    return json({ error: "Internal error" }, 500);
  }
});
