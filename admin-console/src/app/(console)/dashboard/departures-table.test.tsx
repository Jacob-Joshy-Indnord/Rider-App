import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Departure } from "@/lib/api/types";
import { DeparturesTable } from "./departures-table";

const departure = (overrides: Partial<Departure>): Departure => ({
  id: "dep-1",
  routeId: "r-a-metro",
  routeName: "Campus A → Metro",
  scheduledAt: "2026-11-30T08:30:00.000Z",
  seatCount: 12,
  seatsBooked: 0,
  waitlistCount: 0,
  status: "Scheduled",
  ...overrides,
});

const DEPARTURES: Departure[] = [
  departure({ id: "dep-2", routeName: "Campus B → Metro", scheduledAt: "2026-11-30T09:00:00.000Z", seatsBooked: 6, status: "InProgress" }),
  departure({ id: "dep-1", seatsBooked: 12, waitlistCount: 3 }),
  departure({ id: "dep-3", routeName: "Metro → Campus A", scheduledAt: "2026-11-30T07:15:00.000Z", seatsBooked: 9, status: "Completed" }),
  departure({ id: "dep-4", routeName: "Metro → Campus B", scheduledAt: "2026-11-30T17:00:00.000Z", status: "Cancelled" }),
];

function rowFor(routeName: string) {
  return screen.getByRole("rowheader", { name: routeName }).closest("tr")!;
}

describe("DeparturesTable", () => {
  it("lists every departure with route, time, seats booked / seat count, waitlist and status", () => {
    render(<DeparturesTable departures={DEPARTURES} timeZone="UTC" />);

    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual(["Route", "Scheduled", "Seats booked", "Waitlist", "Status", "Actions"]);

    const cells = (name: string) =>
      within(rowFor(name))
        .getAllByRole("cell")
        .map((c) => c.textContent);
    expect(cells("Campus A → Metro").slice(0, 4)).toEqual(["08:30", "12 / 1212 of 12 seats", "3", "Scheduled"]);
    expect(cells("Campus B → Metro").slice(0, 4)).toEqual(["09:00", "6 / 126 of 12 seats", "0", "In progress"]);
    expect(cells("Metro → Campus A").slice(0, 4)).toEqual(["07:15", "9 / 129 of 12 seats", "0", "Completed"]);
    expect(cells("Metro → Campus B").slice(0, 4)).toEqual(["17:00", "0 / 120 of 12 seats", "0", "Cancelled"]);
  });

  it("orders departures by scheduled time", () => {
    render(<DeparturesTable departures={DEPARTURES} timeZone="UTC" />);
    const routes = screen.getAllByRole("rowheader").map((h) => h.textContent);
    expect(routes).toEqual(["Metro → Campus A", "Campus A → Metro", "Campus B → Metro", "Metro → Campus B"]);
  });

  it("formats times in the console time zone", () => {
    render(<DeparturesTable departures={[DEPARTURES[1]]} timeZone="Asia/Kolkata" />);
    expect(screen.getByText("14:00")).toHaveAttribute("datetime", "2026-11-30T08:30:00.000Z");
  });

  it("links every row to its departure manifest", () => {
    render(<DeparturesTable departures={DEPARTURES} timeZone="UTC" />);
    expect(screen.getByRole("link", { name: "Manifest for Campus A → Metro at 08:30" })).toHaveAttribute(
      "href",
      "/departures/dep-1/manifest",
    );
    expect(screen.getAllByRole("link", { name: /^Manifest for/ })).toHaveLength(4);
  });

  it("offers cancel on scheduled departures only", async () => {
    const onCancel = vi.fn();
    render(<DeparturesTable departures={DEPARTURES} timeZone="UTC" onCancel={onCancel} />);

    const cancelButtons = screen.getAllByRole("button", { name: /^Cancel / });
    expect(cancelButtons).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Cancel Campus A → Metro at 08:30" }));
    expect(onCancel).toHaveBeenCalledWith(expect.objectContaining({ id: "dep-1" }));
  });

  it("shows an empty state when nothing is scheduled", () => {
    render(<DeparturesTable departures={[]} timeZone="UTC" />);
    expect(screen.getByText("No departures are scheduled today.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
