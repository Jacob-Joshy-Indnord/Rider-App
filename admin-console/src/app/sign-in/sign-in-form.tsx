"use client";

import { useActionState, useId } from "react";
import type { SignInState } from "./state";

interface SignInFormProps {
  action: (previous: SignInState, formData: FormData) => Promise<SignInState>;
  next?: string;
}

const INITIAL_STATE: SignInState = { status: "idle" };

export function SignInForm({ action, next }: SignInFormProps) {
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);
  const errorId = useId();
  const hasCredentialError = state.status === "error" && state.reason !== "unavailable";

  return (
    <form action={formAction} noValidate className="space-y-5" aria-describedby={state.status !== "idle" ? errorId : undefined}>
      {next ? <input type="hidden" name="next" value={next} /> : null}

      {state.status === "access-denied" ? (
        <div id={errorId} role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          <p className="font-semibold">Access denied</p>
          <p className="mt-1">{state.message}</p>
        </div>
      ) : null}
      {state.status === "error" ? (
        <p id={errorId} role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          {state.message}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-sm font-medium text-slate-800">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.status === "idle" ? undefined : state.email}
          required
          aria-invalid={hasCredentialError || undefined}
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/40 aria-[invalid=true]:border-red-500"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-sm font-medium text-slate-800">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={hasCredentialError || undefined}
          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/40 aria-[invalid=true]:border-red-500"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        aria-disabled={isPending}
        className="w-full rounded-md bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
