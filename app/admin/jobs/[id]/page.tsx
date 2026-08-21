import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import { updateJobStatusAction } from "@/app/actions/admin";

type JobDetail = {
  id: number;
  title: string;
  description: string;
  eligibility_criteria: string | null;
  job_type: "job" | "internship";
  location: string | null;
  start_date: string;
  end_date: string;
  status: "pending" | "approved" | "rejected";
  employers: {
    company_name: string;
    website: string | null;
    contact_person: string | null;
    contact_phone: string | null;
  } | null;
  faculties: { name: string } | null;
};

export default async function AdminJobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: job } = await supabase
    .from("job_postings")
    .select(
      "id, title, description, eligibility_criteria, job_type, location, start_date, end_date, status, employers(company_name, website, contact_person, contact_phone), faculties(name)"
    )
    .eq("id", id)
    .maybeSingle<JobDetail>();

  if (!job) notFound();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/admin/jobs" className="text-sm font-medium text-slate-500 hover:text-slate-700">
        ← Back to job postings
      </Link>

      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{job.title}</h1>
            <p className="text-slate-600">{job.employers?.company_name}</p>
          </div>
          <StatusPill status={job.status} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
          <div>
            <dt className="font-medium text-slate-500">Type</dt>
            <dd className="capitalize">{job.job_type}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Faculty</dt>
            <dd>{job.faculties?.name ?? "All faculties"}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Location</dt>
            <dd>{job.location ?? "—"}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Dates</dt>
            <dd>
              {job.start_date} → {job.end_date}
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Contact</dt>
            <dd>
              {job.employers?.contact_person}
              {job.employers?.contact_phone ? ` · ${job.employers.contact_phone}` : ""}
            </dd>
          </div>
          {job.employers?.website && (
            <div>
              <dt className="font-medium text-slate-500">Website</dt>
              <dd>
                <a href={job.employers.website} target="_blank" rel="noreferrer" className="underline">
                  {job.employers.website}
                </a>
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-6 flex flex-col gap-4">
          <div>
            <h2 className="font-semibold">Description</h2>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{job.description}</p>
          </div>
          {job.eligibility_criteria && (
            <div>
              <h2 className="font-semibold">Eligibility</h2>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                {job.eligibility_criteria}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-2">
          <form action={updateJobStatusAction.bind(null, job.id, "approved")}>
            <button
              type="submit"
              disabled={job.status === "approved"}
              className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
            >
              Approve
            </button>
          </form>
          <form action={updateJobStatusAction.bind(null, job.id, "rejected")}>
            <button
              type="submit"
              disabled={job.status === "rejected"}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
            >
              {job.status === "approved" ? "Deactivate" : "Reject"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
