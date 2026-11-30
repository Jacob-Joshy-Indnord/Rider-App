import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { RedirectSignal, cookieJar, cookiesMock, notFoundMock, redirectMock, resetNextMocks } from "@/test/next-mocks";
import { createMockConsoleApi } from "@/lib/api/mock";
import { SESSION_COOKIE } from "@/lib/session-cookie";

vi.mock("next/headers", () => ({ cookies: async () => cookiesMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock, notFound: notFoundMock }));

let api = createMockConsoleApi();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  getConsoleApi: () => api,
}));

const { default: ManifestPage } = await import("./page");
const params = (departureId: string) => ({ params: Promise.resolve({ departureId }) });

describe("ManifestPage", () => {
  beforeEach(() => {
    resetNextMocks();
    api = createMockConsoleApi();
    cookieJar.set(SESSION_COOKIE, { value: "mock-token:u-disp-1" });
  });

  it("shows a dispatcher the departure's riders by stop with their statuses", async () => {
    render(await ManifestPage(params("dep-3")));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Manifest: Metro → Campus A");
    expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Boarded").length).toBeGreaterThan(0);
    expect(screen.getAllByText("No-show").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Confirmed").length).toBeGreaterThan(0);
    // The only control on the page is navigation back to the dashboard.
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual(["/dashboard"]);
  });

  it("returns not-found for an unknown departure", async () => {
    await expect(ManifestPage(params("dep-missing"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
  });

  it("ends the session when the backend denies the caller", async () => {
    cookieJar.set(SESSION_COOKIE, { value: "mock-token:u-rider-1" });
    await expect(ManifestPage(params("dep-3"))).rejects.toEqual(new RedirectSignal("/session/end?reason=access-denied"));
  });
});
