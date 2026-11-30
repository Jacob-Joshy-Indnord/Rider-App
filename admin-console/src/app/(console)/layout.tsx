import Link from "next/link";
import { DASHBOARD_PATH } from "@/lib/routes";
import { requireSessionToken } from "@/lib/session";
import { signOut } from "./actions";

/** Shell for every signed-in console page. */
export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  await requireSessionToken();

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <nav aria-label="Console" className="flex items-center gap-6">
            <span className="text-sm font-semibold text-slate-900">Dispatcher console</span>
            <Link href={DASHBOARD_PATH} className="text-sm text-slate-700 underline-offset-4 hover:underline focus-visible:underline">
              All trips
            </Link>
          </nav>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-md px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-6 py-8 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
