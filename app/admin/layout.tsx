import { requireRole } from "@/lib/auth-guard";
import { AppNav } from "@/components/AppNav";
import { ChatWidget } from "@/components/ChatWidget";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("admin");

  return (
    <div className="flex flex-1 flex-col">
      <AppNav
        title="UCP CSO Admin"
        fullName={profile.full_name}
        links={[
          { href: "/admin", label: "Dashboard" },
          { href: "/admin/students", label: "Students" },
          { href: "/admin/employers", label: "Employers" },
          { href: "/admin/jobs", label: "Jobs" },
          { href: "/admin/applications", label: "Applications" },
          { href: "/admin/admins", label: "Admins" },
        ]}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      <ChatWidget />
    </div>
  );
}
