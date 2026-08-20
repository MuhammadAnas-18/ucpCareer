import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import { reviewEmployerAction } from "@/app/actions/admin";
import type { Employer } from "@/lib/types";

export default async function AdminEmployersPage() {
  const supabase = await createClient();
  const { data: employers } = await supabase
    .from("employers")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Employer[]>();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Employer accounts</h1>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(employers ?? []).map((employer) => (
              <tr key={employer.id}>
                <td className="px-4 py-3 font-medium">
                  {employer.company_name}
                  {employer.website && (
                    <a
                      href={employer.website}
                      target="_blank"
                      rel="noreferrer"
                      className="ml-2 text-xs font-normal text-slate-500 underline"
                    >
                      website
                    </a>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {employer.contact_person}
                  <br />
                  <span className="text-xs text-slate-400">{employer.contact_phone}</span>
                </td>
                <td className="px-4 py-3">
                  <StatusPill status={employer.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <form action={reviewEmployerAction.bind(null, employer.id, "approved")}>
                      <button
                        type="submit"
                        disabled={employer.status === "approved"}
                        className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                      >
                        Approve
                      </button>
                    </form>
                    <form action={reviewEmployerAction.bind(null, employer.id, "rejected")}>
                      <button
                        type="submit"
                        disabled={employer.status === "rejected"}
                        className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                      >
                        Reject
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {employers?.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  No employer accounts yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
