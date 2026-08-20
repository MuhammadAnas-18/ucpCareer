import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

/**
 * Server-side role gate for layouts. Redirects to /login if unauthenticated
 * or the signed-in user's role isn't in `allowed`. Returns the authenticated
 * supabase client, user, and profile for the caller to reuse.
 */
export async function requireRole(allowed: Role | Role[]) {
  const roles = Array.isArray(allowed) ? allowed : [allowed];
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !roles.includes((profile as Profile).role)) {
    redirect("/login");
  }

  return { supabase, user, profile: profile as Profile };
}
