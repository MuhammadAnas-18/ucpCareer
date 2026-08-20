import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Faculty } from "@/lib/types";
import { NewJobForm } from "./NewJobForm";

export default async function NewJobPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: employer } = await supabase
    .from("employers")
    .select("status")
    .eq("user_id", user!.id)
    .single();

  if (!employer || employer.status !== "approved") {
    redirect("/employer");
  }

  const { data: faculties } = await supabase.from("faculties").select("id, name").order("name");

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Post a job</h1>
      <NewJobForm faculties={(faculties as Faculty[]) ?? []} />
    </div>
  );
}
