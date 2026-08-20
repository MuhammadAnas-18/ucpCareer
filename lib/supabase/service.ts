import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Privileged Supabase client using the service-role key. Bypasses RLS entirely.
 *
 * Server-only — never import this from a Client Component or expose the
 * service-role key to the browser. Used for: the admin "create admin" flow
 * (auth.admin.createUser) and one-off seed scripts.
 */
export function createServiceClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
