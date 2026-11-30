import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Departure } from "@/lib/api/types";
import { CancelDepartureDialog } from "./cancel-departure-dialog";
import type { CancelOutcome } from "./cancel-outcome";

const DEPARTURE: Departure = {
  id: "dep-4",
  routeId: "r-a-metro",
  routeName: "Campus A → Metro",
  scheduledAt: "2026-11-30T08:30:00.000Z",
  seatCount: 12,
  seatsBooked: 12,
  waitlistCount: 3,
  status: "Scheduled",
};

function setup(cancelAction = vi.fn(async (id: string): Promise<CancelOutcome> => ({
  status: "cancelled",
  departureId: id,
  cancelledBookings: 15,
  ridersNotified: 15,
}))) {
  const onCancelled = vi.fn();
  const onClose = vi.fn();
  render(
    <CancelDepartureDialog
      departure={DEPARTURE}
      timeZone="UTC"
      cancelAction={cancelAction}
      onCancelled={onCancelled}
      onClose={onClose}
    />,
  );
  return { cancelAction, onCancelled, onClose };
}

describe("CancelDepartureDialog", () => {
  it("is a labelled modal showing the departure and the bookings affected", () => {
    setup();
    const dialog = screen.getByRole("dialog", { name: "Cancel this departure?" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveTextContent("Campus A → Metro");
    expect(dialog).toHaveTextContent("08:30");
    expect(dialog).toHaveAccessibleDescription(/15 bookings will be cancelled \(12 confirmed, 3 waitlisted\)/);
  });

  it("puts initial focus on the non-destructive choice", () => {
    setup();
    expect(screen.getByRole("button", { name: "Keep departure" })).toHaveFocus();
  });

  it("on confirm, calls the cancel operation and shows how many riders were notified", async () => {
    const { cancelAction, onCancelled, onClose } = setup();

    await userEvent.click(screen.getByRole("button", { name: "Cancel departure" }));

    expect(cancelAction).toHaveBeenCalledWith("dep-4");
    expect(await screen.findByRole("status")).toHaveTextContent("15 riders were notified.");
    expect(screen.getByRole("dialog", { name: "Departure cancelled" })).toBeInTheDocument();
    expect(onCancelled).toHaveBeenCalledWith(expect.objectContaining({ departureId: "dep-4", ridersNotified: 15 }));
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("uses the singular for a single notified rider", async () => {
    setup(vi.fn(async (): Promise<CancelOutcome> => ({ status: "cancelled", departureId: "dep-4", cancelledBookings: 1, ridersNotified: 1 })));
    await userEvent.click(screen.getByRole("button", { name: "Cancel departure" }));
    expect(await screen.findByRole("status")).toHaveTextContent("1 rider was notified.");
  });

  it("shows a pending state while cancelling", async () => {
    let resolve!: (outcome: CancelOutcome) => void;
    setup(vi.fn(() => new Promise<CancelOutcome>((r) => (resolve = r))));

    await userEvent.click(screen.getByRole("button", { name: "Cancel departure" }));
    expect(screen.getByRole("button", { name: "Cancelling…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Keep departure" })).toBeDisabled();

    resolve({ status: "cancelled", departureId: "dep-4", cancelledBookings: 15, ridersNotified: 15 });
    await screen.findByRole("status");
  });

  it.each([
    ["the Keep departure button", async () => userEvent.click(screen.getByRole("button", { name: "Keep departure" }))],
    ["Escape", async () => userEvent.keyboard("{Escape}")],
  ])("dismissing with %s closes without cancelling", async (_how, dismiss) => {
    const { cancelAction, onCancelled, onClose } = setup();
    await dismiss();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(cancelAction).not.toHaveBeenCalled();
    expect(onCancelled).not.toHaveBeenCalled();
  });

  it("keeps the dialog open with an alert when the cancel fails", async () => {
    const { onCancelled, onClose } = setup(
      vi.fn(async (): Promise<CancelOutcome> => ({ status: "error", message: "The departure could not be cancelled. Try again." })),
    );
    await userEvent.click(screen.getByRole("button", { name: "Cancel departure" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("could not be cancelled");
    expect(screen.getByRole("button", { name: "Cancel departure" })).toBeEnabled();
    expect(onCancelled).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("keeps keyboard focus inside the dialog", async () => {
    setup();
    const keep = screen.getByRole("button", { name: "Keep departure" });
    const confirm = screen.getByRole("button", { name: "Cancel departure" });
    await userEvent.tab();
    expect(confirm).toHaveFocus();
    await userEvent.tab();
    expect(keep).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(confirm).toHaveFocus();
  });

  it("returns focus to the main region when the trigger is gone", async () => {
    const main = document.createElement("main");
    main.id = "main";
    main.tabIndex = -1;
    const trigger = document.createElement("button");
    main.appendChild(trigger);
    document.body.appendChild(main);
    trigger.focus();
    const { unmount } = render(
      <CancelDepartureDialog departure={DEPARTURE} timeZone="UTC" cancelAction={vi.fn()} onCancelled={vi.fn()} onClose={vi.fn()} />,
    );
    trigger.remove(); // the cancelled row no longer offers Cancel
    unmount();
    await waitFor(() => expect(main).toHaveFocus());
    main.remove();
  });
});
