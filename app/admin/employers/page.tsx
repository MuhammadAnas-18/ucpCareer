import { createClient } from "@/lib/supabase/server";
import { StatusPill } from "@/components/StatusPill";
import { SearchInput } from "@/components/SearchInput";
import { reviewEmployerAction } from "@/app/actions/admin";
import type { Employer } from "@/lib/types";

export default async function AdminEmployersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();
  const { data: employers } = await supabase
    .from("employers")
    .select("*")
    .order("created_at", { ascending: false })
    .returns<Employer[]>();

  const filtered = q
    ? (employers ?? []).filter((e) => {
        const needle = q.toLowerCase();
        return (
          e.company_name.toLowerCase().includes(needle) ||
          (e.contact_person ?? "").toLowerCase().includes(needle)
        );
      })
    : (employers ?? []);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Employer accounts</h1>

      <form className="flex gap-3" method="get">
        <SearchInput defaultValue={q} placeholder="Search by company or contact name…" />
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
              <th className="px-4 py-3">Company</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((employer) => (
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
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  {q ? "No employers match your search." : "No employer accounts yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
