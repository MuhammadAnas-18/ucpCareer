// chat-proxy — assembles the current approved+active jobs list server-side
// and forwards the caller's chat message to the n8n jobs-chatbot workflow,
// so the n8n webhook URL never reaches the browser and the bot can only see
// jobs the caller is actually allowed to see (RLS applies to the query
// below using the caller's own JWT — never the service-role key here).
//
// Input: JSON { message }
// Auth: required, caller must be a 'student' or 'admin' (employers are
// scoped to their own postings elsewhere and don't get the chat widget).
// Output: { reply }

import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type JobRow = {
  title: string;
  job_type: string;
  location: string | null;
  end_date: string;
  faculties: { name: string } | null;
  employers: { company_name: string } | null;
};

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
      .select("role, faculty_id")
      .eq("id", user.id)
      .single();
    if (profile?.role !== "student" && profile?.role !== "admin") {
      return json({ error: "Forbidden" }, 403);
    }

    const body = await req.json().catch(() => null);
    const message = body?.message;
    if (!message || typeof message !== "string") {
      return json({ error: "message is required" }, 400);
    }

    const today = new Date().toISOString().slice(0, 10);
    const { data: jobs } = await supabase
      .from("job_postings")
      .select("title, job_type, location, end_date, faculties(name), employers(company_name)")
      .eq("status", "approved")
      .lte("start_date", today)
      .gte("end_date", today)
      .returns<JobRow[]>();

    const jobsText =
      (jobs ?? [])
        .map(
          (j) =>
            `- ${j.title} (${j.job_type}) at ${j.employers?.company_name ?? "Unknown employer"} — ${
              j.faculties?.name ?? "All faculties"
            }${j.location ? `, ${j.location}` : ""}. Apply by ${j.end_date}.`
        )
        .join("\n") || "No open postings right now.";

    const webhookUrl = Deno.env.get("N8N_CHAT_WEBHOOK_URL");
    if (!webhookUrl) return json({ error: "Chat service is not configured" }, 500);

    // The n8n workflow uses a Chat Trigger node, which reserves `chatInput`
    // and `sessionId` (camelCase) as its special-cased fields rather than
    // the plain `message`/`session_id` a generic Webhook node would expect.
    // `jobs_text` rides along as an ordinary extra field — n8n passes
    // unrecognized body fields straight through to $json for downstream
    // nodes to read.
    const n8nRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "sendMessage",
        chatInput: message,
        sessionId: `user-${user.id}`,
        jobs_text: jobsText,
      }),
    });
    if (!n8nRes.ok) {
      return json({ error: `Chat service returned ${n8nRes.status}` }, 502);
    }

    const data = await n8nRes.json();
    // Tolerate whichever field name the workflow's final node ends up
    // producing (reply per the brief; output/text are common
    // LangChain-node defaults).
    const reply = data.reply ?? data.output ?? data.text;
    if (typeof reply !== "string") {
      console.error("chat-proxy: unrecognized n8n response shape:", data);
      return json({ error: "Chat service returned an unexpected response" }, 502);
    }
    return json({ reply }, 200);
  } catch (err) {
    console.error("chat-proxy error:", err);
    return json({ error: "Internal error" }, 500);
  }
});
