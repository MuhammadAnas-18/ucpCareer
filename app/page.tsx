import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

const FEATURES = [
  {
    title: "Verified opportunities",
    description:
      "Every employer and every posting is reviewed by the CSO before it reaches you — no spam, no scams.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    ),
  },
  {
    title: "Instant AI resume check",
    description:
      "Score your resume against any job description in seconds — matched keywords, gaps, and concrete suggestions.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0 1 12 15a9.065 9.065 0 0 0-6.23-.693L5 14.5m14.8.8 1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0 1 12 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5"
      />
    ),
  },
  {
    title: "One place, start to finish",
    description:
      "Browse, filter by faculty and type, apply with your resume, and chat with the CSO assistant — no email back-and-forth.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
      />
    ),
  },
];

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
    <div className="flex flex-1 flex-col bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-400 to-sky-400 text-sm font-bold text-slate-950">
              CS
            </span>
            <span className="text-base font-semibold tracking-tight text-white">
              UCP Career Services Office
            </span>
          </div>
          <nav className="flex items-center gap-3 text-sm font-medium">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                className="rounded-full bg-white px-4 py-2 text-slate-900 transition hover:bg-slate-200"
              >
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full px-4 py-2 text-slate-300 transition hover:text-white"
                >
                  Log in
                </Link>
                <Link
                  href="/signup/student"
                  className="rounded-full bg-white px-4 py-2 text-slate-900 transition hover:bg-slate-200"
                >
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col overflow-hidden">
        {/* Ambient glow — decorative only, no content */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/2 top-[-10rem] h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-3xl" />
          <div className="absolute right-[-8rem] top-40 h-[28rem] w-[28rem] rounded-full bg-sky-500/10 blur-3xl" />
        </div>

        <section className="relative mx-auto flex max-w-4xl flex-col items-center gap-8 px-6 pb-20 pt-24 text-center sm:pt-32">
          <span className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium tracking-wide text-slate-300">
            University of Central Punjab · Career Services Office
          </span>

          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
            Jobs &amp; internships,{" "}
            <span className="bg-gradient-to-r from-indigo-400 to-sky-300 bg-clip-text text-transparent">
              curated
            </span>{" "}
            for UCP students
          </h1>

          <p className="max-w-2xl text-balance text-lg leading-relaxed text-slate-400">
            Browse employer-verified opportunities, get instant AI feedback on your resume
            against any job description, and apply — all in one place from the Career Services
            Office.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/signup/student"
              className="rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-slate-900 shadow-lg shadow-white/10 transition hover:bg-slate-200"
            >
              I&rsquo;m a student
            </Link>
            <Link
              href="/signup/employer"
              className="rounded-full border border-white/15 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              I&rsquo;m an employer
            </Link>
          </div>

          <p className="max-w-xl text-sm text-slate-500">
            Student sign-up is restricted to @ucp.edu.pk email addresses. Employer accounts and
            job postings are reviewed by the CSO before going live.
          </p>
        </section>

        <section className="relative mx-auto grid w-full max-w-6xl gap-4 px-6 pb-28 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-white/20 hover:bg-white/[0.05]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="mb-4 h-9 w-9 text-indigo-300"
              >
                {feature.icon}
              </svg>
              <h2 className="font-semibold text-white">{feature.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                {feature.description}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-slate-500 sm:flex-row">
          <span>© {new Date().getFullYear()} UCP Career Services Office</span>
          <Link href="/login" className="text-slate-400 underline-offset-4 hover:text-white hover:underline">
            CSO staff &amp; admin login
          </Link>
        </div>
      </footer>
    </div>
  );
}
