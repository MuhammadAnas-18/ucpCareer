import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import { AtsFeedback } from "@/components/AtsFeedback";
import { SearchInput } from "@/components/SearchInput";

type ApplicantRow = {
  id: number;
  ats_score: number | null;
  matched_keywords: string[] | null;
  missing_keywords: string[] | null;
  ats_suggestions: string[] | null;
  applied_at: string;
  resume_path: string;
  profiles: { full_name: string | null } | null;
};

export default async function EmployerJobApplicantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id } = await params;
  const { q } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: employer } = await supabase
    .from("employers")
    .select("id")
    .eq("user_id", user!.id)
    .single();

  const { data: job } = await supabase
    .from("job_postings")
    .select("id, title, status, employer_id")
    .eq("id", id)
    .maybeSingle();

  if (!job || job.employer_id !== employer?.id) notFound();

  const { data: applications } = await supabase
    .from("applications")
    .select(
      "id, ats_score, matched_keywords, missing_keywords, ats_suggestions, applied_at, resume_path, profiles(full_name)"
    )
    .eq("job_posting_id", id)
    .order("applied_at", { ascending: false })
    .returns<ApplicantRow[]>();

  const filteredApplications = q
    ? (applications ?? []).filter((a) =>
        (a.profiles?.full_name ?? "").toLowerCase().includes(q.toLowerCase())
      )
    : (applications ?? []);

  const applicants = await Promise.all(
    filteredApplications.map(async (app) => {
      const { data: signed } = await supabase.storage
        .from("resumes")
        .createSignedUrl(app.resume_path, 60 * 5);
      return { ...app, resumeUrl: signed?.signedUrl ?? null };
    })
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{job.title}</h1>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm text-slate-500">Posting status:</span>
          <StatusPill status={job.status} />
        </div>
      </div>

      <form className="flex gap-3" method="get">
        <SearchInput defaultValue={q} placeholder="Search applicants by name…" />
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Search
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Applicant</th>
              <th className="px-4 py-3">Applied</th>
              <th className="px-4 py-3">ATS score</th>
              <th className="px-4 py-3">Resume</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {applicants.map((app) => (
              <tr key={app.id}>
                <td className="px-4 py-3 font-medium">{app.profiles?.full_name ?? "—"}</td>
                <td className="px-4 py-3">{new Date(app.applied_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <AtsFeedback
                    score={app.ats_score}
                    matched={app.matched_keywords}
                    missing={app.missing_keywords}
                    suggestions={app.ats_suggestions}
                  />
                </td>
                <td className="px-4 py-3">
                  {app.resumeUrl ? (
                    <a href={app.resumeUrl} target="_blank" rel="noreferrer" className="font-medium underline">
                      Download
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
            {applicants.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  {q ? "No applicants match your search." : "No applicants yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
