import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let dashboardHref: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    const role = profile?.role as Role | undefined;
    dashboardHref = role === "admin" ? "/admin" : role === "employer" ? "/employer" : "/jobs";
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold">UCP Career Services Office</span>
          <nav className="flex items-center gap-4 text-sm font-medium">
            {dashboardHref ? (
              <Link href={dashboardHref} className="rounded-md bg-slate-900 px-4 py-2 text-white">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-slate-700 hover:text-slate-900">
                  Log in
                </Link>
                <Link
                  href="/signup/student"
                  className="rounded-md bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
                >
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-1 flex-col items-center justify-center gap-8 px-6 py-24 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Jobs &amp; internships, curated for UCP students
        </h1>
        <p className="max-w-2xl text-lg text-slate-600">
          Browse employer-verified opportunities, get instant AI feedback on your resume against
          any job description, and apply — all in one place from the Career Services Office.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/signup/student"
            className="rounded-md bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-700"
          >
            I&rsquo;m a student
          </Link>
          <Link
            href="/signup/employer"
            className="rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            I&rsquo;m an employer
          </Link>
        </div>
        <p className="text-sm text-slate-500">
          Student sign-up is restricted to @ucp.edu.pk email addresses. Employer accounts and job
          postings are reviewed by the CSO before going live.
        </p>
      </main>
    </div>
  );
}
