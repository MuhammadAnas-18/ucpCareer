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
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-lg font-semibold">
            {title}
          </Link>
          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-slate-900">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4 text-sm">
          {fullName && <span className="text-slate-500">{fullName}</span>}
          <form action={logoutAction}>
            <button type="submit" className="font-medium text-slate-700 hover:text-slate-900">
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
