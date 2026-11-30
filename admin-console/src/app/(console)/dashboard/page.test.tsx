import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RedirectSignal, cookieJar, cookiesMock, redirectMock, resetNextMocks } from "@/test/next-mocks";
import { createMockConsoleApi } from "@/lib/api/mock";
import { SESSION_COOKIE } from "@/lib/session-cookie";

vi.mock("next/headers", () => ({ cookies: async () => cookiesMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock, useRouter: () => ({ refresh: vi.fn() }) }));

let api = createMockConsoleApi();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  getConsoleApi: () => api,
}));

const { default: DashboardPage } = await import("./page");

describe("DashboardPage", () => {
  beforeEach(() => {
    resetNextMocks();
    api = createMockConsoleApi();
  });

  it("lists every departure for a signed-in dispatcher", async () => {
    cookieJar.set(SESSION_COOKIE, { value: "mock-token:u-disp-1" });
    const departures = await api.listDepartures("mock-token:u-disp-1");

    render(await DashboardPage());

    expect(screen.getByRole("heading", { level: 1, name: "All trips" })).toBeInTheDocument();
    // One body row per departure, plus the header row.
    expect(screen.getAllByRole("row")).toHaveLength(departures.length + 1);
    expect(screen.getAllByRole("rowheader")).toHaveLength(departures.length);
  });

  it("sends a visitor without a session to sign-in", async () => {
    await expect(DashboardPage()).rejects.toEqual(new RedirectSignal("/sign-in"));
  });

  it("ends an expired session", async () => {
    cookieJar.set(SESSION_COOKIE, { value: "stale" });
    await expect(DashboardPage()).rejects.toEqual(new RedirectSignal("/session/end?reason=expired"));
  });

  it("ends the session of a caller the backend refuses as non-dispatcher", async () => {
    cookieJar.set(SESSION_COOKIE, { value: "mock-token:u-rider-1" });
    await expect(DashboardPage()).rejects.toEqual(new RedirectSignal("/session/end?reason=access-denied"));
  });
});
