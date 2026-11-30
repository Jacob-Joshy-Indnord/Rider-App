/**
 * Domain types for the dispatcher admin console.
 *
 * These mirror the dispatcher-role backend operations the console calls:
 * sign-in, all-trips view, cancel departure and manifest read.
 */

export const DISPATCHER_ROLE = "dispatcher";

export interface ConsoleUser {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

export interface SignInResult {
  token: string;
  user: ConsoleUser;
}

export type DepartureStatus = "Scheduled" | "InProgress" | "Completed" | "Cancelled";

export interface Departure {
  id: string;
  routeId: string;
  routeName: string;
  /** ISO-8601 timestamp of the scheduled departure. */
  scheduledAt: string;
  seatCount: number;
  seatsBooked: number;
  waitlistCount: number;
  status: DepartureStatus;
}

export interface CancelDepartureResult {
  departureId: string;
  cancelledBookings: number;
  ridersNotified: number;
}

export type ManifestRiderStatus = "Confirmed" | "Boarded" | "NoShow";

export interface ManifestRider {
  bookingId: string;
  riderName: string;
  status: ManifestRiderStatus;
}

export interface ManifestStop {
  stopId: string;
  stopName: string;
  /** Position of the stop along the route, starting at 1. */
  sequence: number;
  riders: ManifestRider[];
}

export interface DepartureManifest {
  departure: Departure;
  stops: ManifestStop[];
}

export interface ConsoleApi {
  signIn(email: string, password: string): Promise<SignInResult>;
  listDepartures(token: string, options?: { date?: string }): Promise<Departure[]>;
  getDeparture(token: string, departureId: string): Promise<Departure>;
  cancelDeparture(token: string, departureId: string): Promise<CancelDepartureResult>;
  getManifest(token: string, departureId: string): Promise<DepartureManifest>;
}
