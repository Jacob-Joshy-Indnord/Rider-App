// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import { SESSION_COOKIE } from "@/lib/session-cookie";

describe("GET /session/end", () => {
  it("clears the session and returns to sign-in with the reason", () => {
    const response = GET(new NextRequest("https://console.example/session/end?reason=access-denied"));
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/sign-in");
    expect(location.searchParams.get("reason")).toBe("access-denied");
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
  });

  it("drops unknown reasons", () => {
    const response = GET(new NextRequest("https://console.example/session/end?reason=<script>"));
    expect(new URL(response.headers.get("location")!).search).toBe("");
  });
});
