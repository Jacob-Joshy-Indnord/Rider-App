import Link from "next/link";
import type { Departure } from "@/lib/api/types";
import { DepartureStatusBadge } from "@/components/status-badge";
import { formatTime } from "@/lib/format";
import { departureManifestPath } from "@/lib/routes";

interface DeparturesTableProps {
  departures: Departure[];
  timeZone: string;
  /** Opens the cancel-departure confirmation; offered for scheduled departures only. */
  onCancel?: (departure: Departure) => void;
}

export function isCancellable(departure: Departure): boolean {
  return departure.status === "Scheduled";
}

export function DeparturesTable({ departures, timeZone, onCancel }: DeparturesTableProps) {
  if (departures.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-600">
        No departures are scheduled today.
      </p>
    );
  }

  const rows = [...departures].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));

  return (
    <div className="overflow-x-auto rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <caption className="sr-only">Today&apos;s departures</caption>
        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3">Route</th>
            <th scope="col" className="px-4 py-3">Scheduled</th>
            <th scope="col" className="px-4 py-3 text-right">Seats booked</th>
            <th scope="col" className="px-4 py-3 text-right">Waitlist</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((departure) => {
            const time = formatTime(departure.scheduledAt, timeZone);
            const label = `${departure.routeName} at ${time}`;
            return (
              <tr key={departure.id} className="align-middle">
                <th scope="row" className="px-4 py-3 text-left font-medium text-slate-900">
                  {departure.routeName}
                </th>
                <td className="px-4 py-3 tabular-nums">
                  <time dateTime={departure.scheduledAt}>{time}</time>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  <span aria-hidden="true">
                    {departure.seatsBooked} / {departure.seatCount}
                  </span>
                  <span className="sr-only">
                    {departure.seatsBooked} of {departure.seatCount} seats
                  </span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{departure.waitlistCount}</td>
                <td className="px-4 py-3">
                  <DepartureStatusBadge status={departure.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={departureManifestPath(departure.id)}
                      aria-label={`Manifest for ${label}`}
                      className="rounded-md px-3 py-1.5 font-medium text-sky-800 ring-1 ring-inset ring-sky-300 hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
                    >
                      Manifest
                    </Link>
                    {onCancel && isCancellable(departure) ? (
                      <button
                        type="button"
                        onClick={() => onCancel(departure)}
                        aria-label={`Cancel ${label}`}
                        aria-haspopup="dialog"
                        className="rounded-md px-3 py-1.5 font-medium text-red-800 ring-1 ring-inset ring-red-300 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
