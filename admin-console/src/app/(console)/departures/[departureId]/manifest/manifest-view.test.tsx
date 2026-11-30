import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { DepartureManifest } from "@/lib/api/types";
import { ManifestView } from "./manifest-view";

const MANIFEST: DepartureManifest = {
  departure: {
    id: "dep-3",
    routeId: "r-metro-a",
    routeName: "Metro → Campus A",
    scheduledAt: "2026-11-30T08:15:00.000Z",
    seatCount: 12,
    seatsBooked: 4,
    waitlistCount: 0,
    status: "InProgress",
  },
  // Deliberately out of order: the view sorts by route sequence.
  stops: [
    {
      stopId: "s2",
      stopName: "Campus A Library",
      sequence: 2,
      riders: [{ bookingId: "b-3", riderName: "Chen Wei", status: "Confirmed" }],
    },
    {
      stopId: "s1",
      stopName: "Metro Station",
      sequence: 1,
      riders: [
        { bookingId: "b-1", riderName: "Aarav Shah", status: "Boarded" },
        { bookingId: "b-2", riderName: "Bea Lindqvist", status: "NoShow" },
        { bookingId: "b-4", riderName: "Divya Rao", status: "Confirmed" },
      ],
    },
    { stopId: "s3", stopName: "Campus A Main Gate", sequence: 3, riders: [] },
  ],
};

describe("ManifestView", () => {
  it("identifies the departure", () => {
    render(<ManifestView manifest={MANIFEST} timeZone="UTC" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Manifest: Metro → Campus A, 08:15");
    expect(screen.getByText("In progress")).toBeInTheDocument();
    expect(screen.getByText("4 confirmed riders")).toBeInTheDocument();
  });

  it("lists confirmed riders by boarding stop in route order, each marked Confirmed, Boarded or No-show", () => {
    render(<ManifestView manifest={MANIFEST} timeZone="UTC" />);

    const stopHeadings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(stopHeadings).toEqual(["1.Metro Station3 riders", "2.Campus A Library1 rider", "3.Campus A Main Gate0 riders"]);

    const ridersAt = (stopName: string) =>
      within(screen.getByRole("region", { name: new RegExp(stopName) }))
        .queryAllByRole("listitem")
        .map((item) => item.textContent);
    expect(ridersAt("Metro Station")).toEqual(["Aarav ShahBoarded", "Bea LindqvistNo-show", "Divya RaoConfirmed"]);
    expect(ridersAt("Campus A Library")).toEqual(["Chen WeiConfirmed"]);
    expect(ridersAt("Campus A Main Gate")).toEqual([]);
    expect(within(screen.getByRole("region", { name: /Campus A Main Gate/ })).getByText("No riders boarding here.")).toBeInTheDocument();
  });

  it("summarises boarding statuses", () => {
    render(<ManifestView manifest={MANIFEST} timeZone="UTC" />);
    const summary = screen.getByLabelText("Boarding summary");
    expect(summary).toHaveTextContent("Confirmed2Boarded1No-show1");
  });

  it("is read-only: no control can change a rider's boarding or no-show status", () => {
    const { container } = render(<ManifestView manifest={MANIFEST} timeZone="UTC" />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    expect(screen.queryAllByRole("switch")).toHaveLength(0);
    expect(screen.queryAllByRole("combobox")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(container.querySelectorAll("form, input, select, textarea, [contenteditable]")).toHaveLength(0);
  });

  it("shows rider names only", () => {
    const { container } = render(<ManifestView manifest={MANIFEST} timeZone="UTC" />);
    expect(container).not.toHaveTextContent("b-1");
  });

  it("handles a departure with no confirmed riders", () => {
    render(
      <ManifestView manifest={{ ...MANIFEST, stops: MANIFEST.stops.map((s) => ({ ...s, riders: [] })) }} timeZone="UTC" />,
    );
    expect(screen.getByText("No confirmed riders on this departure.")).toBeInTheDocument();
  });
});
