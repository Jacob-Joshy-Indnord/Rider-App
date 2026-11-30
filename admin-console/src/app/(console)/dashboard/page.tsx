import type { Metadata } from "next";
import { getConsoleApi, type Departure } from "@/lib/api";
import { consoleTimeZone, formatDate } from "@/lib/format";
import { redirectOnAuthError, requireSessionToken } from "@/lib/session";
import { cancelDeparture } from "./actions";
import { DashboardDepartures } from "./dashboard-departures";

export const metadata: Metadata = { title: "All trips · Dispatcher console" };

/** All-trips dashboard: today's departures (same range as the departure catalog). */
export default async function DashboardPage() {
  const token = await requireSessionToken();
  let departures: Departure[];
  try {
    departures = await getConsoleApi().listDepartures(token);
  } catch (error) {
    redirectOnAuthError(error);
  }
  const timeZone = consoleTimeZone();

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-6">
      <header>
        <h1 id="dashboard-heading" className="text-2xl font-semibold text-slate-900">
          All trips
        </h1>
        <p className="mt-1 text-sm text-slate-600">Departures for today, {formatDate(new Date(), timeZone)}.</p>
      </header>
      <DashboardDepartures departures={departures} timeZone={timeZone} cancelAction={cancelDeparture} />
    </section>
  );
}
