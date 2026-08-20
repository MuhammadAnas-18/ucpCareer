import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";

export function AppNav({
  title,
  fullName,
  links,
}: {
  title: string;
  fullName: string | null;
  links: { href: string; label: string }[];
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-indigo-500 to-sky-400 text-xs font-bold text-white">
              CS
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-900">{title}</span>
          </Link>
          <nav className="hidden items-center gap-1 text-sm font-medium text-slate-600 sm:flex">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {fullName && <span className="hidden text-slate-500 sm:inline">{fullName}</span>}
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-full border border-slate-200 px-3.5 py-1.5 font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Log out
            </button>
          </form>
        </div>
      </div>
      <nav className="flex items-center gap-1 overflow-x-auto px-6 pb-3 text-sm font-medium text-slate-600 sm:hidden">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap rounded-full px-3 py-1.5 transition hover:bg-slate-100 hover:text-slate-900"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
