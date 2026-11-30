import type { DepartureStatus, ManifestRiderStatus } from "@/lib/api/types";

/**
 * Display formatting for console pages. Server and client must format with the
 * same time zone to avoid hydration mismatches, so pages pass it down explicitly.
 */

export function consoleTimeZone(): string {
  return process.env.CONSOLE_TIME_ZONE || Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(iso));
}

export function formatDate(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(date);
}

export const DEPARTURE_STATUS_LABEL: Record<DepartureStatus, string> = {
  Scheduled: "Scheduled",
  InProgress: "In progress",
  Completed: "Completed",
  Cancelled: "Cancelled",
};

export const RIDER_STATUS_LABEL: Record<ManifestRiderStatus, string> = {
  Confirmed: "Confirmed",
  Boarded: "Boarded",
  NoShow: "No-show",
};
