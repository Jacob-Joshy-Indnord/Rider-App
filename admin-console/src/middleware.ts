import { NextResponse, type NextRequest } from "next/server";
import { SIGN_IN_PATH, isPublicPath } from "@/lib/routes";
import { SESSION_COOKIE } from "@/lib/session-cookie";

/**
 * Every console page requires a session; unauthenticated visitors are
 * redirected to sign-in, remembering where they were headed.
 * Role checks happen at sign-in and on every backend call.
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isPublicPath(pathname) || request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.next();
  }
  const signInUrl = new URL(SIGN_IN_PATH, request.url);
  if (pathname !== "/") signInUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico|css|js)$).*)"],
};
