import { beforeEach, describe, expect, it, vi } from "vitest";
import { RedirectSignal, cookieJar, cookiesMock, redirectMock, resetNextMocks } from "@/test/next-mocks";
import { createMockConsoleApi } from "@/lib/api/mock";
import { SESSION_COOKIE } from "@/lib/session-cookie";

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/headers", () => ({ cookies: async () => cookiesMock }));
vi.mock("next/navigation", () => ({ redirect: redirectMock }));

let api = createMockConsoleApi();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  getConsoleApi: () => api,
}));

const { cancelDeparture } = await import("./actions");

describe("cancelDeparture action", () => {
  beforeEach(() => {
    resetNextMocks();
    revalidatePath.mockClear();
    api = createMockConsoleApi();
    cookieJar.set(SESSION_COOKIE, { value: "mock-token:u-disp-1" });
  });

  it("cancels the departure, reports riders notified and refreshes the dashboard", async () => {
    const outcome = await cancelDeparture("dep-4");

    expect(outcome).toEqual({ status: "cancelled", departureId: "dep-4", cancelledBookings: 15, ridersNotified: 15 });
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard");
    expect((await api.getDeparture("mock-token:u-disp-1", "dep-4")).status).toBe("Cancelled");
  });

  it("explains when the departure can no longer be cancelled", async () => {
    const outcome = await cancelDeparture("dep-1"); // already Completed
    expect(outcome).toMatchObject({ status: "error", message: expect.stringContaining("can no longer be cancelled") });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("reports unexpected failures generically", async () => {
    vi.spyOn(api, "cancelDeparture").mockRejectedValueOnce(new Error("ECONNRESET"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    expect(await cancelDeparture("dep-4")).toEqual({ status: "error", message: "The departure could not be cancelled. Try again." });
  });

  it("requires a session", async () => {
    cookieJar.clear();
    await expect(cancelDeparture("dep-4")).rejects.toEqual(new RedirectSignal("/sign-in"));
  });

  it("ends the session when the backend denies the caller", async () => {
    cookieJar.set(SESSION_COOKIE, { value: "mock-token:u-rider-1" });
    await expect(cancelDeparture("dep-4")).rejects.toEqual(new RedirectSignal("/session/end?reason=access-denied"));
    expect(redirectMock).toHaveBeenCalledTimes(1);
  });
});
