import { requireRole } from "@/lib/auth-guard";
import { AppNav } from "@/components/AppNav";

export default async function EmployerLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("employer");

  return (
    <div className="flex flex-1 flex-col">
      <AppNav
        title="UCP CSO Job Portal"
        fullName={profile.full_name}
        links={[
          { href: "/employer", label: "Dashboard" },
          { href: "/employer/jobs/new", label: "Post a job" },
        ]}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
