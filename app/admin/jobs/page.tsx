import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import { SearchInput } from "@/components/SearchInput";
import { updateJobStatusAction } from "@/app/actions/admin";

type JobRow = {
  id: number;
  title: string;
  job_type: "job" | "internship";
  status: "pending" | "approved" | "rejected";
  end_date: string;
  employers: { company_name: string } | null;
};

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();
  const { data: jobs } = await supabase
    .from("job_postings")
    .select("id, title, job_type, status, end_date, employers(company_name)")
    .order("created_at", { ascending: false })
    .returns<JobRow[]>();

  const filtered = q
    ? (jobs ?? []).filter((j) => {
        const needle = q.toLowerCase();
        return (
          j.title.toLowerCase().includes(needle) ||
          (j.employers?.company_name ?? "").toLowerCase().includes(needle)
        );
      })
    : (jobs ?? []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Job postings</h1>

      <form className="flex gap-3" method="get">
        <SearchInput defaultValue={q} placeholder="Search by title or employer…" />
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
              <th className="px-4 py-3">Employer</th>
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
                <td className="px-4 py-3 text-slate-600">{job.employers?.company_name}</td>
                <td className="px-4 py-3 capitalize">{job.job_type}</td>
                <td className="px-4 py-3">{job.end_date}</td>
                <td className="px-4 py-3">
                  <StatusPill status={job.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/admin/jobs/${job.id}`}
                      className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      View
                    </Link>
                    <form action={updateJobStatusAction.bind(null, job.id, "approved")}>
                      <button
                        type="submit"
                        disabled={job.status === "approved"}
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                      >
                        Approve
                      </button>
                    </form>
                    <form action={updateJobStatusAction.bind(null, job.id, "rejected")}>
                      <button
                        type="submit"
                        disabled={job.status === "rejected"}
                        className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                      >
                        {job.status === "approved" ? "Deactivate" : "Reject"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  {q ? "No job postings match your search." : "No job postings yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
