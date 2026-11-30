import type { Metadata } from "next";
import { signIn } from "./actions";
import { ACCESS_DENIED_MESSAGE } from "./state";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in · Dispatcher console" };

const NOTICES: Record<string, string> = {
  expired: "Your session has ended. Sign in again to continue.",
  "access-denied": `Access denied. ${ACCESS_DENIED_MESSAGE}`,
  "signed-out": "You have been signed out.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; reason?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const notice = typeof params.reason === "string" ? NOTICES[params.reason] : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-md ring-1 ring-slate-200">
        <h1 className="text-xl font-semibold text-slate-900">Dispatcher console</h1>
        <p className="mt-1 text-sm text-slate-600">Sign in with your dispatcher account.</p>
        {notice ? (
          <p role="status" className="mt-5 rounded-md bg-slate-100 px-4 py-3 text-sm text-slate-800">
            {notice}
          </p>
        ) : null}
        <div className="mt-6">
          <SignInForm action={signIn} next={next} />
        </div>
      </div>
    </main>
  );
}
