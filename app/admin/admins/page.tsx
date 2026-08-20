import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { CreateAdminForm } from "./CreateAdminForm";

export default async function AdminAdminsPage() {
  const supabase = await createClient();
  const { data: admins } = await supabase
    .from("profiles")
    .select("id, full_name, created_at")
    .eq("role", "admin")
    .order("created_at", { ascending: true });

  // profiles doesn't store email (it lives in auth.users); look each one up
  // with the service-role key to show it in the list.
  const service = createServiceClient();
  const rows = await Promise.all(
    (admins ?? []).map(async (admin) => {
      const { data } = await service.auth.admin.getUserById(admin.id);
      return { ...admin, email: data.user?.email ?? "—" };
    })
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Admins</h1>
        <p className="text-sm text-slate-600">
          Create additional CSO admin accounts. No sign-up form, no invite email, no magic link —
          you set the password directly and hand it to them.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Since</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((admin) => (
                <tr key={admin.id}>
                  <td className="px-4 py-3 font-medium">{admin.full_name ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{admin.email}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(admin.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <CreateAdminForm />
      </div>
    </div>
  );
}
