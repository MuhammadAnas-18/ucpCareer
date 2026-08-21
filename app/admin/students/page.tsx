import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { SearchInput } from "@/components/SearchInput";

type StudentRow = {
  id: string;
  full_name: string | null;
  created_at: string;
  faculties: { name: string } | null;
};

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();

  const { data: students } = await supabase
    .from("profiles")
    .select("id, full_name, created_at, faculties(name)")
    .eq("role", "student")
    .order("created_at", { ascending: false })
    .returns<StudentRow[]>();

  // profiles doesn't store email (it lives in auth.users); look each one up
  // with the service-role key so search can match on it too.
  const service = createServiceClient();
  const rows = await Promise.all(
    (students ?? []).map(async (student) => {
      const { data } = await service.auth.admin.getUserById(student.id);
      return { ...student, email: data.user?.email ?? "" };
    })
  );

  const filtered = q
    ? rows.filter((s) => {
        const needle = q.toLowerCase();
        return (
          (s.full_name ?? "").toLowerCase().includes(needle) ||
          s.email.toLowerCase().includes(needle) ||
          (s.faculties?.name ?? "").toLowerCase().includes(needle)
        );
      })
    : rows;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Students</h1>

      <form className="flex gap-3" method="get">
        <SearchInput defaultValue={q} placeholder="Search by name, email, or faculty…" />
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
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Faculty</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((student) => (
              <tr key={student.id}>
                <td className="px-4 py-3 font-medium">{student.full_name ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600">{student.email}</td>
                <td className="px-4 py-3 text-slate-600">{student.faculties?.name ?? "—"}</td>
                <td className="px-4 py-3 text-slate-500">
                  {new Date(student.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  {q ? "No students match your search." : "No students yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
