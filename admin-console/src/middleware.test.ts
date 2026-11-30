// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "./middleware";
import { SESSION_COOKIE } from "@/lib/session-cookie";

function request(path: string, cookie?: string) {
  const req = new NextRequest(new URL(path, "https://console.example"));
  if (cookie) req.cookies.set(SESSION_COOKIE, cookie);
  return req;
}

describe("console middleware", () => {
  it.each(["/dashboard", "/departures/dep-4/cancel", "/departures/dep-4/manifest"])(
    "redirects an unauthenticated visitor from %s to sign-in",
    (path) => {
      const response = middleware(request(path));
      expect(response.status).toBe(307);
      const location = new URL(response.headers.get("location")!);
      expect(location.pathname).toBe("/sign-in");
      expect(location.searchParams.get("next")).toBe(path);
    },
  );

  it("redirects the console root to sign-in without a return path", () => {
    const location = new URL(middleware(request("/")).headers.get("location")!);
    expect(location.pathname).toBe("/sign-in");
    expect(location.searchParams.has("next")).toBe(false);
  });

  it("keeps the query string in the return path", () => {
    const location = new URL(middleware(request("/dashboard?date=2026-11-30")).headers.get("location")!);
    expect(location.searchParams.get("next")).toBe("/dashboard?date=2026-11-30");
  });

  it("lets the sign-in page through", () => {
    expect(middleware(request("/sign-in")).headers.get("location")).toBeNull();
  });

  it("lets a signed-in visitor through", () => {
    expect(middleware(request("/dashboard", "token")).headers.get("location")).toBeNull();
  });
});
