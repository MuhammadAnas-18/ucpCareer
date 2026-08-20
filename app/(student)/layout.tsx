import { requireRole } from "@/lib/auth-guard";
import { AppNav } from "@/components/AppNav";
import { ChatWidget } from "@/components/ChatWidget";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("student");

  return (
    <div className="flex flex-1 flex-col">
      <AppNav
        title="UCP CSO Job Portal"
        fullName={profile.full_name}
        links={[{ href: "/jobs", label: "Jobs" }]}
      />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      <ChatWidget />
    </div>
  );
}
