import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import { AtsCheckModal } from "./AtsCheckModal";
import { ApplyForm } from "./ApplyForm";

type JobDetail = {
  id: number;
  title: string;
  description: string;
  eligibility_criteria: string | null;
  job_type: "job" | "internship";
  location: string | null;
  start_date: string;
  end_date: string;
  employers: { company_name: string; website: string | null } | null;
  faculties: { name: string } | null;
};

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: job } = await supabase
    .from("job_postings")
    .select(
      "id, title, description, eligibility_criteria, job_type, location, start_date, end_date, employers(company_name, website), faculties(name)"
    )
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle<JobDetail>();

  if (!job) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: existingApplication } = user
    ? await supabase
        .from("applications")
        .select("id")
        .eq("job_posting_id", id)
        .eq("student_id", user.id)
        .maybeSingle()
    : { data: null };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{job.title}</h1>
            <p className="text-slate-600">{job.employers?.company_name}</p>
          </div>
          <StatusPill status={job.job_type} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600">
          <div>
            <dt className="font-medium text-slate-500">Faculty</dt>
            <dd>{job.faculties?.name ?? "All faculties"}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Location</dt>
            <dd>{job.location ?? "—"}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Apply by</dt>
            <dd>{job.end_date}</dd>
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

        <div className="mt-6">
          <AtsCheckModal jobPostingId={job.id} />
        </div>
      </div>

      {existingApplication ? (
        <p className="rounded-md bg-slate-100 px-4 py-3 text-sm font-medium text-slate-700">
          You&apos;ve already applied to this job.
        </p>
      ) : (
        <ApplyForm jobPostingId={job.id} />
      )}
    </div>
  );
}
