import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";

type JobRow = {
  id: number;
  title: string;
  job_type: "job" | "internship";
  location: string | null;
  start_date: string;
  end_date: string;
  employers: { company_name: string } | null;
  faculties: { name: string } | null;
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; q?: string }>;
}) {
  const { type, q } = await searchParams;
  const supabase = await createClient();

  const today = new Date().toISOString().slice(0, 10);
  let query = supabase
    .from("job_postings")
    .select("id, title, job_type, location, start_date, end_date, employers(company_name), faculties(name)")
    .eq("status", "approved")
    .lte("start_date", today)
    .gte("end_date", today)
    .order("created_at", { ascending: false });

  // No faculty filter here by choice — a student only ever sees their own
  // faculty's postings plus faculty-agnostic ones, enforced by RLS
  // (job_postings' select policy), not by this query. There's nothing to
  // toggle: it's not a default that can be widened, it's the actual
  // visibility boundary, so there's no faculty picker in the UI below.
  if (type) query = query.eq("job_type", type);
  if (q) query = query.ilike("title", `%${q}%`);

  const { data: jobs, error } = await query.returns<JobRow[]>();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Open jobs &amp; internships</h1>
        <p className="text-sm text-slate-600">
          Approved postings for your faculty (plus ones open to all faculties) currently accepting
          applications.
        </p>
      </div>

      <form className="flex flex-wrap gap-3 rounded-lg border border-slate-200 bg-white p-4" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by title…"
          className="min-w-[200px] flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          name="type"
          defaultValue={type ?? ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          <option value="job">Job</option>
          <option value="internship">Internship</option>
        </select>
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Filter
        </button>
      </form>

      {error && <p className="text-sm text-red-600">Couldn&apos;t load jobs: {error.message}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        {(jobs ?? []).map((job) => (
          <Link
            key={job.id}
            href={`/jobs/${job.id}`}
            className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-5 transition hover:border-slate-400"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold">{job.title}</h2>
              <StatusPill status={job.job_type} />
            </div>
            <p className="text-sm text-slate-600">{job.employers?.company_name}</p>
            <p className="text-xs text-slate-500">
              {job.faculties?.name ?? "All faculties"} {job.location ? `· ${job.location}` : ""}
            </p>
            <p className="text-xs text-slate-400">Apply by {job.end_date}</p>
          </Link>
        ))}
        {jobs?.length === 0 && (
          <p className="text-sm text-slate-500">No open postings match your filters right now.</p>
        )}
      </div>
    </div>
  );
}
