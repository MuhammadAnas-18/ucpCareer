import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import { SearchInput } from "@/components/SearchInput";
import type { Employer, JobPosting } from "@/lib/types";

const BANNER_COPY: Record<Employer["status"], { tone: string; message: string }> = {
  pending: {
    tone: "bg-amber-50 text-amber-800 border-amber-200",
    message: "Your account is pending CSO approval. You'll be able to post jobs once approved.",
  },
  approved: {
    tone: "bg-emerald-50 text-emerald-800 border-emerald-200",
    message: "Your account is approved. You can post jobs and manage applicants.",
  },
  rejected: {
    tone: "bg-red-50 text-red-800 border-red-200",
    message: "Your account was not approved. Contact the CSO for details.",
  },
};

export default async function EmployerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: employer } = await supabase
    .from("employers")
    .select("*")
    .eq("user_id", user!.id)
    .single<Employer>();

  const { data: postings } = employer
    ? await supabase
        .from("job_postings")
        .select("*")
        .eq("employer_id", employer.id)
        .order("created_at", { ascending: false })
        .returns<JobPosting[]>()
    : { data: [] };

  const banner = employer ? BANNER_COPY[employer.status] : null;

  const filtered = q
    ? (postings ?? []).filter((job) => job.title.toLowerCase().includes(q.toLowerCase()))
    : (postings ?? []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Employer dashboard</h1>

      {banner && (
        <div className={`rounded-lg border px-4 py-3 text-sm font-medium ${banner.tone}`}>
          {banner.message}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">My postings</h2>
        {employer?.status === "approved" && (
          <Link
            href="/employer/jobs/new"
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Post a job
          </Link>
        )}
      </div>

      <form className="flex gap-3" method="get">
        <SearchInput defaultValue={q} placeholder="Search your postings by title…" />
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
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((job) => (
              <tr key={job.id}>
                <td className="px-4 py-3 font-medium">{job.title}</td>
                <td className="px-4 py-3 capitalize">{job.job_type}</td>
                <td className="px-4 py-3">{job.end_date}</td>
                <td className="px-4 py-3">
                  <StatusPill status={job.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/employer/jobs/${job.id}`} className="font-medium underline">
                    View applicants
                  </Link>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  {q ? "No postings match your search." : "You haven't posted any jobs yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
