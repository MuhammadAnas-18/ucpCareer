"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { edgeFunctionUrl } from "@/lib/edge-functions";
import type { AtsResult } from "@/lib/types";

export function AtsCheckModal({ jobPostingId }: { jobPostingId: number }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AtsResult | null>(null);

  async function checkResume(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("Not signed in");

      const body = new FormData();
      body.append("job_posting_id", String(jobPostingId));
      body.append("resume_file", file);

      const res = await fetch(edgeFunctionUrl("score-resume"), {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
        body,
      });

      if (!res.ok) throw new Error(`ATS service returned ${res.status}`);
      const data: AtsResult = await res.json();
      setResult(data);
    } catch {
      setError("Couldn't score your resume right now. Try again shortly.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
      >
        Check my resume
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">ATS resume check</h2>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form onSubmit={checkResume} className="mt-4 flex flex-col gap-3">
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="text-sm"
              />
              <button
                type="submit"
                disabled={!file || loading}
                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {loading ? "Scoring…" : "Score my resume against this job"}
              </button>
            </form>

            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

            {result && (
              <div className="mt-4 flex flex-col gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold">{result.ats_score}</span>
                  <span className="text-slate-500">/ 100 match score</span>
                </div>
                <div>
                  <p className="font-medium text-emerald-700">Matched keywords</p>
                  <p className="text-slate-600">{result.matched_keywords.join(", ") || "—"}</p>
                </div>
                <div>
                  <p className="font-medium text-red-700">Missing keywords</p>
                  <p className="text-slate-600">{result.missing_keywords.join(", ") || "—"}</p>
                </div>
                <div>
                  <p className="font-medium">Suggestions</p>
                  <ul className="list-inside list-disc text-slate-600">
                    {result.suggestions.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
