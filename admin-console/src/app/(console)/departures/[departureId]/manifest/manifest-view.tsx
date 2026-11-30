import type { DepartureManifest, ManifestRiderStatus } from "@/lib/api/types";
import { DepartureStatusBadge, RiderStatusBadge } from "@/components/status-badge";
import { RIDER_STATUS_LABEL, formatTime } from "@/lib/format";
import { plural } from "@/lib/plural";

interface ManifestViewProps {
  manifest: DepartureManifest;
  timeZone: string;
}

const STATUS_ORDER: ManifestRiderStatus[] = ["Confirmed", "Boarded", "NoShow"];

/**
 * Read-only departure manifest: confirmed riders grouped by boarding stop in
 * route order, each with their boarding status. Shows rider names only and
 * deliberately has no controls to change boarding or no-show status.
 */
export function ManifestView({ manifest, timeZone }: ManifestViewProps) {
  const { departure } = manifest;
  const stops = [...manifest.stops].sort((a, b) => a.sequence - b.sequence);
  const riders = stops.flatMap((stop) => stop.riders);
  const totals = STATUS_ORDER.map((status) => ({
    status,
    count: riders.filter((rider) => rider.status === status).length,
  }));
  const time = formatTime(departure.scheduledAt, timeZone);

  return (
    <article aria-labelledby="manifest-heading" className="space-y-6">
      <header className="space-y-2">
        <h1 id="manifest-heading" className="text-2xl font-semibold text-slate-900">
          Manifest: {departure.routeName}, <time dateTime={departure.scheduledAt}>{time}</time>
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
          <DepartureStatusBadge status={departure.status} />
          <span>{plural(riders.length, "confirmed rider")}</span>
        </div>
        <dl aria-label="Boarding summary" className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {totals.map(({ status, count }) => (
            <div key={status} className="flex gap-1.5">
              <dt className="text-slate-600">{RIDER_STATUS_LABEL[status]}</dt>
              <dd className="font-semibold tabular-nums text-slate-900">{count}</dd>
            </div>
          ))}
        </dl>
      </header>

      {riders.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-600">
          No confirmed riders on this departure.
        </p>
      ) : (
        <ol className="space-y-4">
          {stops.map((stop) => {
            const headingId = `stop-${stop.stopId}`;
            return (
              <li key={stop.stopId}>
                <section aria-labelledby={headingId} className="rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
                  <h2 id={headingId} className="flex items-baseline justify-between gap-4 border-b border-slate-100 px-4 py-3">
                    <span className="font-semibold text-slate-900">
                      <span className="mr-2 tabular-nums text-slate-500">{stop.sequence}.</span>
                      {stop.stopName}
                    </span>
                    <span className="text-sm font-normal text-slate-600">{plural(stop.riders.length, "rider")}</span>
                  </h2>
                  {stop.riders.length === 0 ? (
                    <p className="px-4 py-3 text-sm text-slate-500">No riders boarding here.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {stop.riders.map((rider) => (
                        <li key={rider.bookingId} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                          <span className="text-slate-900">{rider.riderName}</span>
                          <RiderStatusBadge status={rider.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </li>
            );
          })}
        </ol>
      )}
    </article>
  );
}
