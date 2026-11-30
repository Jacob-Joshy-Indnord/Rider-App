"use client";

import { useState } from "react";
import type { Departure } from "@/lib/api/types";
import { CancelDepartureDialog } from "./cancel-departure-dialog";
import type { CancelDepartureAction } from "./cancel-outcome";
import { DeparturesTable } from "./departures-table";

interface DashboardDeparturesProps {
  departures: Departure[];
  timeZone: string;
  cancelAction: CancelDepartureAction;
}

/**
 * Interactive dashboard list: the departures table plus the cancel-departure
 * confirmation dialog. A cancelled departure shows as Cancelled immediately;
 * the server-revalidated list then replaces it.
 */
export function DashboardDepartures({ departures, timeZone, cancelAction }: DashboardDeparturesProps) {
  const [selected, setSelected] = useState<Departure | null>(null);
  const [cancelledIds, setCancelledIds] = useState<ReadonlySet<string>>(new Set());

  const rows = departures.map((d) => (cancelledIds.has(d.id) ? { ...d, status: "Cancelled" as const } : d));

  return (
    <>
      <DeparturesTable departures={rows} timeZone={timeZone} onCancel={setSelected} />
      {selected ? (
        <CancelDepartureDialog
          key={selected.id}
          departure={selected}
          timeZone={timeZone}
          cancelAction={cancelAction}
          onCancelled={({ departureId }) => setCancelledIds((ids) => new Set(ids).add(departureId))}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </>
  );
}
