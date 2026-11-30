"use server";

import { redirect } from "next/navigation";
import { DISPATCHER_ROLE, UnauthorizedError, getConsoleApi } from "@/lib/api";
import { safeReturnPath } from "@/lib/routes";
import { setSessionToken } from "@/lib/session";
import { ACCESS_DENIED_MESSAGE, type SignInState } from "./state";

/**
 * Signs a user in to the console. Only users holding the dispatcher role get
 * a session; everyone else is turned away without a cookie being set.
 */
export async function signIn(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = formData.get("next");

  if (!email || !password) {
    return { status: "error", reason: "missing-fields", message: "Enter your email and password.", email };
  }

  let result;
  try {
    result = await getConsoleApi().signIn(email, password);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return { status: "error", reason: "invalid-credentials", message: "Incorrect email or password.", email };
    }
    console.error("Console sign-in failed", error);
    return { status: "error", reason: "unavailable", message: "Sign-in is unavailable right now. Try again shortly.", email };
  }

  if (!result.user.roles.includes(DISPATCHER_ROLE)) {
    return { status: "access-denied", message: ACCESS_DENIED_MESSAGE, email };
  }

  await setSessionToken(result.token);
  redirect(safeReturnPath(typeof next === "string" ? next : null));
}
