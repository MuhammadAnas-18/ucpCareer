import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import type { Faculty } from "@/lib/types";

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
  searchParams: Promise<{ faculty?: string; type?: string; q?: string }>;
}) {
  const { faculty, type, q } = await searchParams;
  const supabase = await createClient();

  const { data: faculties } = await supabase.from("faculties").select("id, name").order("name");

  // Default view (no ?faculty= at all, e.g. first visit from the nav) is
  // scoped to the student's own faculty plus faculty-agnostic postings —
  // showing every faculty's jobs mixed together by default buries the
  // relevant ones. Explicitly picking "All faculties" (?faculty= empty
  // string, which every dropdown submit sends) or a specific faculty both
  // override that default; RLS still allows browsing anything regardless,
  // this is just a smarter starting point, not a restriction.
  let effectiveFaculty = faculty;
  let defaultedToOwnFaculty = false;
  if (effectiveFaculty === undefined) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: profile } = user
      ? await supabase.from("profiles").select("faculty_id").eq("id", user.id).single()
      : { data: null };
    if (profile?.faculty_id) {
      effectiveFaculty = String(profile.faculty_id);
      defaultedToOwnFaculty = true;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  let query = supabase
    .from("job_postings")
    .select("id, title, job_type, location, start_date, end_date, employers(company_name), faculties(name)")
    .eq("status", "approved")
    .lte("start_date", today)
    .gte("end_date", today)
    .order("created_at", { ascending: false });

  // A selected faculty always includes faculty-agnostic (faculty_id IS
  // NULL) postings too — those are relevant to everyone by definition.
  // effectiveFaculty can come straight from the URL; .or() takes a raw
  // PostgREST filter string (unlike .eq(), it isn't parameterized), so
  // validate it's actually a bare integer before interpolating it in.
  if (effectiveFaculty && /^\d+$/.test(effectiveFaculty)) {
    query = query.or(`faculty_id.eq.${effectiveFaculty},faculty_id.is.null`);
  }
  if (type) query = query.eq("job_type", type);
  if (q) query = query.ilike("title", `%${q}%`);

  const { data: jobs, error } = await query.returns<JobRow[]>();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Open jobs &amp; internships</h1>
        <p className="text-sm text-slate-600">Approved postings currently accepting applications.</p>
        {defaultedToOwnFaculty && (
          <p className="mt-1 text-xs text-slate-500">
            Showing your faculty plus open-to-all postings by default — switch to &quot;All
            faculties&quot; below to see everything.
          </p>
        )}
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
          name="faculty"
          defaultValue={effectiveFaculty ?? ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All faculties</option>
          {((faculties as Faculty[]) ?? []).map((f) => (
            <option key={f.id} value={String(f.id)}>
              {f.name}
            </option>
          ))}
        </select>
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
