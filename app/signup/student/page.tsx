import { AuthCard } from "@/components/AuthCard";
import { createClient } from "@/lib/supabase/server";
import type { Faculty } from "@/lib/types";
import { StudentSignupForm } from "./StudentSignupForm";

export default async function StudentSignupPage() {
  const supabase = await createClient();
  const { data: faculties } = await supabase
    .from("faculties")
    .select("id, name")
    .order("name");

  return (
    <AuthCard title="Student sign-up" subtitle="Restricted to @ucp.edu.pk email addresses.">
      <StudentSignupForm faculties={(faculties as Faculty[]) ?? []} />
    </AuthCard>
  );
}
