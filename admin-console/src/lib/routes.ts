/** Console URL helpers shared by middleware, actions and pages. */

export const SIGN_IN_PATH = "/sign-in";
export const DASHBOARD_PATH = "/dashboard";
export const SESSION_END_PATH = "/session/end";

export const departureManifestPath = (departureId: string) =>
  `/departures/${encodeURIComponent(departureId)}/manifest`;

/** Paths reachable without a dispatcher session. */
export function isPublicPath(pathname: string): boolean {
  return pathname === SIGN_IN_PATH || pathname === SESSION_END_PATH;
}

/**
 * Accepts only same-origin console paths for post-sign-in redirects,
 * so `?next=` cannot be used as an open redirect.
 */
export function safeReturnPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return DASHBOARD_PATH;
  }
  if (isPublicPath(next.split(/[?#]/)[0]) || next === "/") return DASHBOARD_PATH;
  return next;
}
