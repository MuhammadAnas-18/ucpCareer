import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

async function count(
  supabase: Awaited<ReturnType<typeof createClient>>,
  table: "employers" | "job_postings",
  status: string
) {
  const { count } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("status", status);
  return count ?? 0;
}

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const [pendingEmployers, pendingJobs, totalApplications] = await Promise.all([
    count(supabase, "employers", "pending"),
    count(supabase, "job_postings", "pending"),
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .then((r) => r.count ?? 0),
  ]);

  const cards = [
    { label: "Pending employers", value: pendingEmployers, href: "/admin/employers" },
    { label: "Pending job postings", value: pendingJobs, href: "/admin/jobs" },
    { label: "Total applications", value: totalApplications, href: "/admin/applications" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Admin dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-lg border border-slate-200 bg-white p-6 transition hover:border-slate-400"
          >
            <p className="text-3xl font-bold">{card.value}</p>
            <p className="mt-1 text-sm text-slate-600">{card.label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
