import { beforeEach, describe, expect, it, vi } from "vitest";
import { RedirectSignal, cookieJar, cookiesMock, redirectMock, resetNextMocks } from "@/test/next-mocks";
import { createMockConsoleApi } from "@/lib/api/mock";
import { SESSION_COOKIE } from "@/lib/session-cookie";

vi.mock("next/headers", () => ({ cookies: async () => cookiesMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));

const api = createMockConsoleApi();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  getConsoleApi: () => api,
}));

const { signIn } = await import("./actions");
const { ACCESS_DENIED_MESSAGE } = await import("./state");

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

describe("signIn action", () => {
  beforeEach(() => resetNextMocks());

  it("takes a dispatcher to the all-trips dashboard with a session", async () => {
    await expect(
      signIn({ status: "idle" }, form({ email: "dispatcher@indnord.example", password: "dispatch" })),
    ).rejects.toEqual(new RedirectSignal("/dashboard"));

    expect(cookieJar.get(SESSION_COOKIE)?.value).toBeTruthy();
    expect(cookieJar.get(SESSION_COOKIE)?.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });

  it("returns a dispatcher to the console page they originally requested", async () => {
    await expect(
      signIn(
        { status: "idle" },
        form({ email: "dispatcher@indnord.example", password: "dispatch", next: "/departures/dep-4/manifest" }),
      ),
    ).rejects.toEqual(new RedirectSignal("/departures/dep-4/manifest"));
  });

  it("ignores an off-site return path", async () => {
    await expect(
      signIn(
        { status: "idle" },
        form({ email: "dispatcher@indnord.example", password: "dispatch", next: "//evil.example" }),
      ),
    ).rejects.toEqual(new RedirectSignal("/dashboard"));
  });

  it("rejects a user without the dispatcher role with access denied and no session", async () => {
    const state = await signIn({ status: "idle" }, form({ email: "rider@indnord.example", password: "ride" }));

    expect(state).toEqual({ status: "access-denied", message: ACCESS_DENIED_MESSAGE, email: "rider@indnord.example" });
    expect(cookieJar.has(SESSION_COOKIE)).toBe(false);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("reports incorrect credentials without a session", async () => {
    const state = await signIn({ status: "idle" }, form({ email: "dispatcher@indnord.example", password: "nope" }));

    expect(state).toMatchObject({ status: "error", reason: "invalid-credentials" });
    expect(cookieJar.has(SESSION_COOKIE)).toBe(false);
  });

  it("asks for both fields", async () => {
    const state = await signIn({ status: "idle" }, form({ email: "", password: "" }));
    expect(state).toMatchObject({ status: "error", reason: "missing-fields" });
  });

  it("reports an unavailable backend", async () => {
    const spy = vi.spyOn(api, "signIn").mockRejectedValueOnce(new Error("ECONNREFUSED"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    const state = await signIn({ status: "idle" }, form({ email: "dispatcher@indnord.example", password: "dispatch" }));
    expect(state).toMatchObject({ status: "error", reason: "unavailable" });
    spy.mockRestore();
  });
});
