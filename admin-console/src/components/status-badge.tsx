import type { DepartureStatus, ManifestRiderStatus } from "@/lib/api/types";
import { DEPARTURE_STATUS_LABEL, RIDER_STATUS_LABEL } from "@/lib/format";

const TONES = {
  neutral: "bg-slate-100 text-slate-800 ring-slate-300",
  info: "bg-sky-50 text-sky-900 ring-sky-300",
  success: "bg-emerald-50 text-emerald-900 ring-emerald-300",
  danger: "bg-red-50 text-red-900 ring-red-300",
} as const;

const DEPARTURE_TONE: Record<DepartureStatus, keyof typeof TONES> = {
  Scheduled: "neutral",
  InProgress: "info",
  Completed: "success",
  Cancelled: "danger",
};

const RIDER_TONE: Record<ManifestRiderStatus, keyof typeof TONES> = {
  Confirmed: "neutral",
  Boarded: "success",
  NoShow: "danger",
};

function Badge({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function DepartureStatusBadge({ status }: { status: DepartureStatus }) {
  return <Badge tone={DEPARTURE_TONE[status]}>{DEPARTURE_STATUS_LABEL[status]}</Badge>;
}

export function RiderStatusBadge({ status }: { status: ManifestRiderStatus }) {
  return <Badge tone={RIDER_TONE[status]}>{RIDER_STATUS_LABEL[status]}</Badge>;
}
