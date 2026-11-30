"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { Departure } from "@/lib/api/types";
import { formatTime } from "@/lib/format";
import { plural } from "@/lib/plural";
import type { CancelDepartureAction, CancelOutcome } from "./cancel-outcome";

interface CancelDepartureDialogProps {
  departure: Departure;
  timeZone: string;
  cancelAction: CancelDepartureAction;
  /** Called after a successful cancellation, before the dialog is closed. */
  onCancelled: (outcome: Extract<CancelOutcome, { status: "cancelled" }>) => void;
  onClose: () => void;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal confirmation for cancelling a departure. Shows the departure and the
 * bookings that will be cancelled; on confirm it calls the cancel-departure
 * operation and reports how many riders were notified.
 */
export function CancelDepartureDialog({ departure, timeZone, cancelAction, onCancelled, onClose }: CancelDepartureDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const initialFocusRef = useRef<HTMLButtonElement>(null);
  const [outcome, setOutcome] = useState<CancelOutcome | null>(null);
  const [isPending, startTransition] = useTransition();

  const time = formatTime(departure.scheduledAt, timeZone);
  const affectedBookings = departure.seatsBooked + departure.waitlistCount;
  const done = outcome?.status === "cancelled";

  // Move focus into the dialog on open and give it back to the trigger on close.
  // A cancelled row loses its Cancel button, so fall back to the main region.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    initialFocusRef.current?.focus();
    return () => {
      const canRestore = previouslyFocused?.isConnected && previouslyFocused !== document.body;
      const target = canRestore ? previouslyFocused : document.getElementById("main");
      target?.focus();
    };
  }, []);

  // Once cancelled, focus the result so screen readers announce it with the Close action.
  useEffect(() => {
    if (done) initialFocusRef.current?.focus();
  }, [done]);

  function dismiss() {
    if (!isPending) onClose();
  }

  function confirm() {
    startTransition(async () => {
      const result = await cancelAction(departure.id);
      setOutcome(result);
      if (result.status === "cancelled") onCancelled(result);
    });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      dismiss();
      return;
    }
    if (event.key !== "Tab" || !dialogRef.current) return;
    const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" aria-hidden="true" onClick={dismiss} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onKeyDown={handleKeyDown}
        className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
      >
        <h2 id={titleId} className="text-lg font-semibold text-slate-900">
          {done ? "Departure cancelled" : "Cancel this departure?"}
        </h2>

        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md bg-slate-50 px-4 py-3 text-sm">
          <dt className="text-slate-600">Route</dt>
          <dd className="font-medium text-slate-900">{departure.routeName}</dd>
          <dt className="text-slate-600">Departs</dt>
          <dd className="font-medium tabular-nums text-slate-900">
            <time dateTime={departure.scheduledAt}>{time}</time>
          </dd>
        </dl>

        {done ? (
          <p id={descriptionId} role="status" className="mt-4 text-sm text-slate-800">
            {plural(outcome.ridersNotified, "rider was", "riders were")} notified.
          </p>
        ) : (
          <div id={descriptionId} className="mt-4 space-y-2 text-sm text-slate-700">
            <p>
              <strong className="font-semibold text-slate-900">{plural(affectedBookings, "booking")}</strong> will be
              cancelled ({departure.seatsBooked} confirmed, {departure.waitlistCount} waitlisted) and those riders
              notified.
            </p>
            <p>This cannot be undone.</p>
          </div>
        )}

        {outcome?.status === "error" ? (
          <p role="alert" className="mt-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
            {outcome.message}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          {done ? (
            <button
              ref={initialFocusRef}
              type="button"
              onClick={onClose}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Close
            </button>
          ) : (
            <>
              <button
                ref={initialFocusRef}
                type="button"
                onClick={dismiss}
                disabled={isPending}
                className="rounded-md px-4 py-2 text-sm font-medium text-slate-800 ring-1 ring-inset ring-slate-300 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:opacity-60"
              >
                Keep departure
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={isPending}
                className="rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isPending ? "Cancelling…" : "Cancel departure"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
