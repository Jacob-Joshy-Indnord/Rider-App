import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ForbiddenError, UnauthorizedError } from "@/lib/api/errors";
import { SESSION_END_PATH, SIGN_IN_PATH } from "@/lib/routes";
import { SESSION_COOKIE } from "@/lib/session-cookie";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // one dispatcher shift

export async function setSessionToken(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Returns the session token or sends the user to sign-in. */
export async function requireSessionToken(): Promise<string> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect(SIGN_IN_PATH);
  return token;
}

/**
 * Turns backend auth failures into a session reset. Server components cannot
 * delete cookies, so this goes through the session-end route handler.
 * Any other error is rethrown for the nearest error boundary.
 */
export function redirectOnAuthError(error: unknown): never {
  if (error instanceof UnauthorizedError) redirect(`${SESSION_END_PATH}?reason=expired`);
  if (error instanceof ForbiddenError) redirect(`${SESSION_END_PATH}?reason=access-denied`);
  throw error;
}
