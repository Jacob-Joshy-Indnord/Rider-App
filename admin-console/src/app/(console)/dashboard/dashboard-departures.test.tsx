import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMockConsoleApi } from "@/lib/api/mock";
import { DashboardDepartures } from "./dashboard-departures";
import type { CancelDepartureAction } from "./cancel-outcome";

const TOKEN = "mock-token:u-disp-1";

/** Renders the dashboard against the in-memory backend, as the server page would. */
async function setup() {
  const api = createMockConsoleApi(new Date("2026-11-30T00:00:00"));
  const calls: string[] = [];
  const cancelAction: CancelDepartureAction = async (id) => {
    calls.push(id);
    return { status: "cancelled", ...(await api.cancelDeparture(TOKEN, id)) };
  };
  const departures = await api.listDepartures(TOKEN);
  const target = departures.find((d) => d.id === "dep-4")!; // Scheduled, 12 booked + 3 waitlisted
  render(<DashboardDepartures departures={departures} timeZone="UTC" cancelAction={cancelAction} />);
  // Rows are identified by their scheduled time, which is unique in the fixtures.
  const row = () => document.querySelector(`time[datetime="${target.scheduledAt}"]`)!.closest("tr")!;
  return { api, calls, target, row };
}

describe("Dashboard cancel flow", () => {
  it("cancel confirmed: calls the operation, reports riders notified, and the row shows Cancelled", async () => {
    const { api, calls, target, row } = await setup();
    expect(within(row()).getByText("Scheduled")).toBeInTheDocument();

    await userEvent.click(within(row()).getByRole("button", { name: /^Cancel / }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("15 bookings will be cancelled");

    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel departure" }));

    expect(calls).toEqual([target.id]);
    expect(await within(dialog).findByRole("status")).toHaveTextContent("15 riders were notified.");
    expect(within(row()).getByText("Cancelled")).toBeInTheDocument();
    expect(within(row()).queryByRole("button", { name: /^Cancel / })).not.toBeInTheDocument();
    expect((await api.getDeparture(TOKEN, target.id)).status).toBe("Cancelled");

    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("cancel dismissed: the departure and its bookings are unchanged", async () => {
    const { api, calls, target, row } = await setup();
    const before = await api.getManifest(TOKEN, target.id);

    await userEvent.click(within(row()).getByRole("button", { name: /^Cancel / }));
    await userEvent.click(screen.getByRole("button", { name: "Keep departure" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calls).toEqual([]);
    expect(within(row()).getByText("Scheduled")).toBeInTheDocument();
    expect(await api.getDeparture(TOKEN, target.id)).toEqual(target);
    expect(await api.getManifest(TOKEN, target.id)).toEqual(before);
    // Focus returns to the row's Cancel button.
    expect(within(row()).getByRole("button", { name: /^Cancel / })).toHaveFocus();
  });
});
