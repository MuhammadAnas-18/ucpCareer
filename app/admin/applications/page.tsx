import { createClient } from "@/lib/supabase/server";
import { AtsFeedback } from "@/components/AtsFeedback";
import { SearchInput } from "@/components/SearchInput";

type ApplicationRow = {
  id: number;
  ats_score: number | null;
  matched_keywords: string[] | null;
  missing_keywords: string[] | null;
  ats_suggestions: string[] | null;
  applied_at: string;
  resume_path: string;
  profiles: { full_name: string | null } | null;
  job_postings: { title: string } | null;
};

export default async function AdminApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string; q?: string }>;
}) {
  const { job, q } = await searchParams;
  const supabase = await createClient();

  const { data: jobs } = await supabase
    .from("job_postings")
    .select("id, title")
    .order("created_at", { ascending: false });

  let query = supabase
    .from("applications")
    .select(
      "id, ats_score, matched_keywords, missing_keywords, ats_suggestions, applied_at, resume_path, profiles(full_name), job_postings(title)"
    )
    .order("applied_at", { ascending: false });

  if (job) query = query.eq("job_posting_id", job);

  const { data: applications } = await query.returns<ApplicationRow[]>();

  const filtered = q
    ? (applications ?? []).filter((a) => {
        const needle = q.toLowerCase();
        return (
          (a.profiles?.full_name ?? "").toLowerCase().includes(needle) ||
          (a.job_postings?.title ?? "").toLowerCase().includes(needle)
        );
      })
    : (applications ?? []);

  const withUrls = await Promise.all(
    filtered.map(async (app) => {
      const { data: signed } = await supabase.storage
        .from("resumes")
        .createSignedUrl(app.resume_path, 60 * 5);
      return { ...app, resumeUrl: signed?.signedUrl ?? null };
    })
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Applications</h1>

      <form className="flex flex-wrap gap-3" method="get">
        <SearchInput defaultValue={q} placeholder="Search by student or job title…" />
        <select
          name="job"
          defaultValue={job ?? ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All jobs</option>
          {(jobs ?? []).map((j) => (
            <option key={j.id} value={String(j.id)}>
              {j.title}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Filter
        </button>
      </form>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Job</th>
              <th className="px-4 py-3">Applied</th>
              <th className="px-4 py-3">ATS score</th>
              <th className="px-4 py-3">Resume</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {withUrls.map((app) => (
              <tr key={app.id}>
                <td className="px-4 py-3 font-medium">{app.profiles?.full_name ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600">{app.job_postings?.title}</td>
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
            {withUrls.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  {q || job ? "No applications match your filters." : "No applications found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
