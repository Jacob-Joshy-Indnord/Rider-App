import { NextResponse, type NextRequest } from "next/server";
import { SIGN_IN_PATH } from "@/lib/routes";
import { SESSION_COOKIE } from "@/lib/session-cookie";

const REASONS = new Set(["expired", "access-denied", "signed-out"]);

/** Clears the console session and returns to sign-in with an explanatory notice. */
export function GET(request: NextRequest) {
  const reason = request.nextUrl.searchParams.get("reason");
  const target = new URL(SIGN_IN_PATH, request.url);
  if (reason && REASONS.has(reason)) target.searchParams.set("reason", reason);
  const response = NextResponse.redirect(target);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
